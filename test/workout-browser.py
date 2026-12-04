"""Run against an isolated local build with Python Playwright and Chromium."""
import os
import re
import unittest
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


BASE = os.environ.get('FORMA_PREVIEW_URL', 'http://127.0.0.1:8795/')
assert urlsplit(BASE).hostname in {'localhost', '127.0.0.1'}
PAST = '2026-01-15T12:00:00.000Z'
FUTURE = '2031-01-15T12:00:00.000Z'


def workout(id_, title, exercises=None, **fields):
    return {'id': id_, 'title': title, 'date': PAST, 'exercises': exercises or [], **fields}


def exercise(name, weight=0, reps=0, done=False):
    return {'name': name, 'sets': [{'weight': weight, 'reps': reps, 'isDone': done}]}


class Workouts(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(executable_path=os.environ.get('FORMA_CHROMIUM', '/usr/bin/chromium'))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()

    def setUp(self):
        theme = os.environ.get('FORMA_THEME', 'light')
        self.context = self.browser.new_context(
            viewport={'width': 390, 'height': 844}, color_scheme=theme,
            reduced_motion='reduce', service_workers='block'
        )
        local = urlsplit(BASE)
        self.context.route(lambda url: urlsplit(url).netloc != local.netloc, lambda route: route.abort())
        self.page = self.context.new_page()
        self.page.set_default_timeout(3000)
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))

    def tearDown(self):
        self.context.close()
        self.assertEqual(self.errors, [])

    def seed(self, workouts, route):
        self.page.goto(BASE)
        self.page.wait_for_function('() => !!window.__formaBooted')
        self.page.evaluate("""async (workouts) => {
            const { emptyState } = await import('./logic.js');
            const { saveState, flush } = await import('./store.js');
            const state = emptyState();
            state.settings.tourDone = true;
            state.workouts = workouts;
            saveState(state);
            await flush();
        }""", workouts)
        self.page.goto(BASE)
        self.page.wait_for_function('() => !!window.__formaBooted')
        self.go(route)

    def go(self, route):
        self.page.evaluate("(route) => location.hash = route", route)
        self.page.wait_for_function("route => location.hash === '#' + route && document.body.dataset.screen === route.split('-')[0]", arg=route)

    def saved(self):
        return self.page.evaluate("""async () => {
            const { loadState, flush } = await import('./store.js');
            await flush();
            return (await loadState()).workouts;
        }""")

    def pick(self, name):
        self.page.get_by_role('button', name='Добавить упражнение').click()
        self.page.get_by_role('searchbox', name='Найти упражнение').fill(name)
        self.page.locator(f'[data-pick="{name}"]').click()

    def test_legacy_draft_can_start_on_same_record_id(self):
        old = workout('legacy-draft', 'Синтетический старый черновик', [exercise('Отжимания', 0, 8)], finishedAt=None)
        self.seed([old], 'w-legacy-draft')
        self.page.get_by_role('button', name='Начать тренировку', exact=True).click()
        expect(self.page.get_by_role('button', name='Завершить тренировку')).to_be_visible()
        saved = self.saved()
        self.assertEqual([row['id'] for row in saved], ['legacy-draft'])
        self.assertTrue(saved[0]['startedAt'])
        self.assertEqual(saved[0]['exercises'][0]['sets'][0]['reps'], 8)

    def test_empty_strength_row_then_bodyweight(self):
        self.seed([], 'diary')
        self.page.get_by_role('button', name='Пустая тренировка').click()
        self.pick('Отжимания')
        done = self.page.get_by_role('button', name='Подход выполнен').first
        done.click()
        expect(done).to_have_attribute('aria-pressed', 'false')
        expect(self.page.locator('#timer')).to_be_hidden()
        self.page.get_by_role('textbox', name='Повторы').first.fill('8')
        self.page.get_by_role('textbox', name='Вес, кг').first.fill('-1')
        done.click()
        expect(done).to_have_attribute('aria-pressed', 'false')
        self.page.get_by_role('textbox', name='Вес, кг').first.fill('0')
        done.click()
        expect(done).to_have_attribute('aria-pressed', 'true')
        expect(self.page.locator('#timer')).to_be_visible()

    def test_historical_marks_have_no_rest_timer(self):
        self.seed([workout('history', 'Синтетическая история', [exercise('Отжимания', 0, 8, True)], finishedAt=PAST)], 'w-history')
        done = self.page.get_by_role('button', name='Подход выполнен')
        done.click()
        done.click()
        expect(done).to_have_attribute('aria-pressed', 'true')
        expect(self.page.locator('#timer')).to_be_hidden()

    def test_double_start_and_plan_start_resume_same_workout(self):
        self.seed([workout('plan', 'Будущий план', date=FUTURE, planned=True)], 'diary')
        self.page.get_by_role('button', name='Пустая тренировка').evaluate('(button) => { button.click(); button.click(); }')
        self.page.wait_for_function("() => document.body.dataset.screen === 'w'")
        active = self.page.url
        self.go('diary')
        self.page.locator('[data-act="new-workout"]').click()
        expect(self.page).to_have_url(active)
        self.go('w-plan')
        self.page.get_by_role('button', name='Начать сейчас').click()
        expect(self.page).to_have_url(active)
        workouts = self.saved()
        self.assertEqual(len(workouts), 2)
        self.assertEqual(sum(bool(w.get('startedAt')) for w in workouts), 1)
        self.assertTrue(next(w for w in workouts if w['id'] == 'plan')['planned'])

    def test_cardio_distance_survives_reload(self):
        self.seed([], 'diary')
        self.page.get_by_role('button', name='Пустая тренировка').click()
        self.pick('Беговая дорожка')
        self.page.get_by_role('textbox', name='Минуты').fill('12')
        km = self.page.get_by_role('textbox', name='Километры')
        km.fill('1,25')
        self.page.get_by_role('button', name='Подход выполнен').click()
        self.saved()
        self.page.reload()
        expect(km).to_have_value('1,25')
        self.assertEqual(self.saved()[0]['exercises'][0]['sets'][0]['reps'], 1.25)

    def test_empty_workout_requires_confirmation_and_stays_out_of_repeat(self):
        self.seed([], 'diary')
        self.page.get_by_role('button', name='Пустая тренировка').click()
        self.page.get_by_role('button', name='Завершить тренировку').click()
        warning = self.page.get_by_role('dialog')
        expect(warning).to_contain_text('В статистику не попадёт')
        warning.get_by_role('button', name='Сохранить без выполнения').click()
        expect(self.page.locator('[data-act="repeat-last"]')).to_have_count(0)
        expect(self.page.get_by_text('без выполнения', exact=True)).to_be_visible()

    def test_repeat_uses_completed_record_even_with_newer_plan(self):
        workouts = [
            workout('old', 'Готовая история', [exercise('Отжимания', 0, 8, True)], finishedAt=PAST),
            workout('plan', 'Будущий план', [exercise('Беговая дорожка')], date=FUTURE, planned=True),
        ]
        self.seed(workouts, 'diary')
        self.page.get_by_role('button', name='Повторить последнюю').click()
        expect(self.page.get_by_role('heading', name='Готовая история')).to_be_visible()
        expect(self.page.get_by_role('button', name='Подход выполнен')).to_have_attribute('aria-pressed', 'false')

    def test_historical_date_rejects_year_one_without_saving(self):
        self.seed([workout('history', 'История', finishedAt=PAST)], 'w-history')
        date_input = self.page.locator('#w-date')
        previous = date_input.input_value()
        date_input.fill('0001-01-01T12:00')
        expect(date_input).to_have_value(previous)
        expect(self.page.get_by_text('Укажи дату', exact=False)).to_be_visible()
        self.page.reload()
        expect(date_input).to_have_value(previous)
        self.assertEqual(self.saved()[0]['date'], PAST)

    def test_builder_draft_survives_tab_and_reload_until_confirmed_discard(self):
        self.seed([], 'build-gym')
        title = self.page.get_by_label('Название')
        title.fill('Мой черновик')
        self.pick('Отжимания')
        self.go('today')
        self.go('build-gym')
        expect(title).to_have_value('Мой черновик')
        self.page.reload()
        expect(title).to_have_value('Мой черновик')
        expect(self.page.get_by_text('Отжимания', exact=True)).to_be_visible()
        self.page.get_by_role('button', name='Удалить черновик').click()
        self.page.get_by_role('dialog').get_by_role('button', name='Удалить').click()
        self.go('build-gym')
        expect(title).to_have_value('')

    def test_rest_signal_respects_silent_and_vibrate_modes(self):
        active = workout('active', 'Синтетика', [exercise('Отжимания', 0, 8)], startedAt=PAST)
        self.seed([active], 'settings')
        self.page.evaluate('''() => {
          window.vibrationCount = 0;
          window.toneCount = 0;
          Object.defineProperty(navigator, 'vibrate', {configurable:true, value:() => ++window.vibrationCount});
          const proto = window.AudioContext.prototype;
          const oscillator = proto.createOscillator;
          proto.createOscillator = function() { window.toneCount++; return oscillator.call(this); };
        }''')
        self.page.clock.install()
        for mode, expected in [('silent', 0), ('vibrate', 1)]:
            self.go('w-active')
            self.go('settings')
            self.page.get_by_role('combobox', name='Сигнал окончания отдыха').select_option(mode)
            self.page.get_by_role('button', name='60 с', exact=True).click()
            self.go('w-active')
            done = self.page.get_by_role('button',name='Подход выполнен').first
            if done.get_attribute('aria-pressed') == 'true':
                done.click()
            done.click()
            self.page.clock.fast_forward(61000)
            expect(self.page.locator('#timer .grow')).to_have_text('Пора на подход')
            self.assertEqual(self.page.evaluate('() => [window.vibrationCount, window.toneCount]'), [expected, 0])

    def test_rest_timer_pauses_and_resets(self):
        self.seed([workout('active', 'Синтетический отдых', [exercise('Отжимания', 0, 8)], startedAt=PAST)], 'w-active')
        self.page.get_by_role('button', name='Подход выполнен').click()
        timer = self.page.locator('#timer')
        timer.get_by_role('button', name='Пауза').click()
        frozen = timer.get_by_role('timer').inner_text()
        expect(timer).to_contain_text('На паузе')
        timer.get_by_role('button', name='Добавить 15 секунд').click()
        expect(timer.get_by_role('timer')).not_to_have_text(frozen)
        timer.get_by_role('button', name='Остановить таймер').click()
        expect(timer).to_be_hidden()

    def test_expanded_rest_timer_uses_same_clock_and_returns_to_workout(self):
        active = workout('active', 'Синтетика', [exercise('Отжимания', 0, 8)], startedAt=PAST)
        self.seed([active], 'w-active')
        self.page.clock.install()
        done = self.page.get_by_role('button', name='Подход выполнен')
        done.click()
        timer = self.page.locator('#timer')
        opener = timer.get_by_role('button', name='Открыть таймер отдыха')
        opener.click()
        dialog = self.page.get_by_role('dialog', name='Таймер отдыха')
        expect(dialog.get_by_role('timer')).to_have_text('2:00')
        self.page.clock.fast_forward(10000)
        dialog.get_by_role('button', name='Пауза').click()
        self.page.clock.fast_forward(10000)
        expect(dialog.get_by_role('timer')).to_have_text('1:50')
        dialog.get_by_role('button', name='Добавить 15 секунд').click()
        expect(dialog.get_by_role('timer')).to_have_text('2:05')
        dialog.get_by_role('button', name='Начать заново').click()
        expect(dialog.get_by_role('timer')).to_have_text('2:15')
        self.page.keyboard.press('Escape')
        expect(dialog).to_be_hidden()
        expect(opener).to_be_focused()
        expect(timer.get_by_role('timer')).to_have_text('2:15')
        expect(done).to_have_attribute('aria-pressed', 'true')

    def test_removing_and_restoring_set_keeps_data_without_restarting_timer(self):
        active = workout('active', 'Синтетика', [exercise('Отжимания', 0, 8)], startedAt=PAST)
        self.seed([active], 'w-active')
        self.page.get_by_role('button', name='Подход выполнен').click()
        self.page.get_by_role('button', name='Удалить подход').click()
        expect(self.page.locator('#timer')).to_be_hidden()
        self.assertEqual(self.saved()[0]['exercises'][0]['sets'], [])
        undo = self.page.get_by_role('button', name='Вернуть удалённый подход')
        expect(undo).to_be_focused()
        undo.click()
        expect(undo).to_be_hidden()
        expect(self.page.get_by_role('button', name='Подход выполнен')).to_have_attribute('aria-pressed', 'true')
        expect(self.page.locator('#timer')).to_be_hidden()
        self.assertEqual(self.saved()[0]['exercises'][0]['sets'][0]['reps'], 8)

    def test_multi_exercise_index_keeps_marks_and_next_button_opens_the_right_editor(self):
        names = ['Отжимания', 'Жим гантелей лёжа', 'Тяга верхнего блока', 'Подтягивания',
                 'Сгибание рук с гантелями', 'Жим гантелей сидя', 'Скручивания', 'Планка']
        active = workout('long', 'Силовой верх',
                         [exercise(name, 0, 8, i < 2) for i, name in enumerate(names)], startedAt=PAST)
        self.seed([active], 'w-long')
        index = self.page.locator('.workout-index button')
        expect(index).to_have_count(8)
        expect(index.nth(1)).to_contain_text('Выполнено')
        expect(index.nth(2)).to_have_attribute('aria-pressed', 'true')
        index.nth(6).click()
        expect(self.page.locator('#workout-editor .name')).to_contain_text(names[6])
        self.page.get_by_role('textbox', name='Повторы').fill('12')
        self.page.get_by_role('button', name='Следующий подход 3/8').click()
        expect(self.page.locator('#workout-editor .name')).to_contain_text(names[2])
        done = self.page.get_by_role('button', name='Подход выполнен')
        expect(done).to_be_focused()
        done.press('Space')
        expect(self.page.locator('#workout-progress')).to_have_attribute('value', '3')
        self.assertEqual(self.saved()[0]['exercises'][6]['sets'][0]['reps'], 12)

    def test_builder_start_saves_edited_and_reordered_template(self):
        self.seed([], 'build-gym')
        self.page.get_by_role('textbox', name='Название шаблона').fill('Мой силовой верх')
        for name in ['Отжимания', 'Жим гантелей лёжа']:
            self.page.get_by_role('button', name='Добавить упражнение').click()
            self.page.get_by_role('searchbox', name='Найти упражнение').fill(name)
            self.page.locator(f'[data-pick="{name}"]').click()
        rows = self.page.locator('.builder-item')
        expect(rows).to_have_count(2)
        if rows.nth(1).get_attribute('open') is None:
            rows.nth(1).locator('summary').click()
        self.page.get_by_role('button', name='Поднять выше').click()
        expect(self.page.locator('.builder-item summary').first).to_contain_text('Жим гантелей лёжа')
        self.page.get_by_role('button', name='Начать тренировку').click()
        expect(self.page.get_by_role('button', name='Завершить тренировку')).to_be_visible()
        saved = self.saved()
        self.assertEqual(saved[0]['title'], 'Мой силовой верх')
        self.assertEqual([row['name'] for row in saved[0]['exercises']], ['Жим гантелей лёжа', 'Отжимания'])

    def test_statistics_switches_period_without_counting_a_plan(self):
        today = self.page.evaluate('() => new Date().toISOString()')
        self.seed([workout('today', 'Готовая', [exercise('Отжимания', 0, 8, True)], date=today,
                           finishedAt=today, durationMinutes=42),
                   workout('plan', 'План', date=today, planned=True)], 'diary-stats')
        stats = self.page.locator('.diary-statistics')
        expect(stats).to_contain_text('1/3')
        expect(stats).to_contain_text('42 мин')
        expect(stats.locator('.diary-stat-days .done')).to_have_count(1)
        self.page.get_by_role('button', name='Предыдущий период').click()
        expect(stats).to_contain_text('0/3')
        self.page.get_by_role('button', name='Месяц').click()
        expect(stats).to_contain_text('42 мин')
        expect(stats).to_contain_text('Дни тренировок')

    def test_today_marks_plans_and_calendar_saves_in_future_month(self):
        self.seed([], 'today')
        today = self.page.evaluate('() => new Date().toISOString()')
        self.seed([workout('today-plan', 'План сегодня', date=today, planned=True)], 'today')
        day = self.page.locator('.premium-day[aria-current="date"]')
        expect(day).to_have_attribute('aria-label', re.compile('есть план'))
        expect(self.page.locator('.premium-week')).to_contain_text('0 из 7 дней')
        self.page.get_by_role('link', name='Календарь').click()
        self.page.get_by_role('button', name='Следующий месяц').click()
        cell = self.page.locator('.cal-d').first
        day_key = cell.get_attribute('data-day')
        self.assertGreater(day_key, today[:10])
        cell.click()
        self.page.get_by_role('button', name='Пустая тренировка').click()
        saved = self.saved()
        self.assertTrue(any(w['planned'] and w['date'].startswith(day_key) for w in saved))


if __name__ == '__main__':
    unittest.main()
