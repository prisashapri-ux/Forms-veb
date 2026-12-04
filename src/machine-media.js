/** Animation files available for the 67-machine catalog. */
export const MACHINE_VIDEO = Object.freeze({
  'ddx-zhim-grudi': 'anim-chest-press.mp4',
  'ddx-begovaya': 'anim-treadmill.mp4',
  ...Object.fromEntries(['babochka', 'zhim-grudi-blok', 'zhim-plech', 'vertikal-rych', 'gorizont-blok', 'zhim-nogami', 'razgibanie-goleni-blok', 'sgibanie-sidya',
    'zhim-grudi-ugol', 'zhim-grudi-shirokiy', 'zhim-plech-blok', 'brusya-rych', 'tyaga-gorizont', 'gorizont-rych', 'nizhnyaya-tyaga', 'verh-spiny', 'x-tyaga', 'x-tyaga-blok', 'gibrid-tyaga',
    'privedenie-plecha', 'reverse-fly', 'otvedenie-plecha-blok', 'triceps-blok', 'biceps-blok', 'skamya-skotta', 'pullover',
    'sgibanie-lezha', 'razgibanie-goleni-rych', 'gakk', 'mayatnik', 'noski-rych', 'privedenie-beder', 'otvedenie-beder', 'otvedenie-beder-rych', 'otvedenie-beder-blok', 'silovaya-stoyka', 'multi-hip', 'razgibanie-bedra', 'yagodichny-most',
    'razgibanie-spiny', 'skruchivanie', 'skruchivanie-rych', 'ekstenziya', 'ghd', 'stoyka-nog', 'ab-coaster', 'krossover', 'gravitron', 'gantely', 'multistanciya',
    't-grif', 'velo-vert', 'velo-gorizont', 'begovaya-mech', 'grebnoy', 'airbike', 'lyzhny', 'skillbike', 'saykl'].map((key) => [`ddx-${key}`, `anim-ddx-${key}.mp4`])),
  ...Object.fromEntries(['mx-tyaga-ruk', 'mx-vertikal-blok', 'mx-vertikal-tros', 'mx-biceps-upor', 'reverse-hyper', 'sgib-razgib-goleni'].map((key) => [key, `anim-${key}.mp4`])),
});
