// The holidays that the strip at the top of the page knows (news.js writes them).
//
// TO ADD A DAY: one line in one of the two lists. First when it is, then its words in English and
// in Chinese. GREETINGS are written as they stand. LITTLE_DAYS are only names, and the strip asks:
// "Do you know that today is …?" A day belongs to the season it falls in, and is only shown while
// the page is in that season: December to February in the snow, March to May in the garden,
// September to November under the maples, June to August on the plain page.
// To see another date on this computer, add ?day=2026-12-25 to the address.
(() => {
  'use strict';
  const [SUN, MON, TUE, WED, THU, FRI, SAT] = [0, 1, 2, 3, 4, 5, 6];
  const DAY = 86400000;

  // ---- when a day is: each of these gives a test for a date (always noon, local time) ----------
  const shift = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
  const on = (month, day) => date => date.getMonth() + 1 === month && date.getDate() === day;
  // The nth such weekday of a month; -1 is the last one.
  const nth = (n, weekday, month) => date => date.getMonth() + 1 === month && date.getDay() === weekday
    && (n > 0 ? Math.ceil(date.getDate() / 7) === n : shift(date, 7).getMonth() + 1 !== month);
  const after = (days, rule) => date => rule(shift(date, -days));
  // From the first day of a rule, this many days long.
  const lasting = (days, rule) => date => Array.from({ length: days }, (_, i) => i).some(i => rule(shift(date, -i)));
  const dates = (...list) => date => list.includes([date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-'));
  const dayOfYear = n => date => Math.round((date - new Date(date.getFullYear(), 0, 1, 12)) / DAY) + 1 === n;
  // Western Easter, by the usual (Meeus) reckoning.
  const easter = date => {
    const y = date.getFullYear(), a = y % 19, b = Math.floor(y / 100), c = y % 100;
    const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7;
    const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
    return on(Math.floor(n / 31), n % 31 + 1)(date);
  };
  // Other calendars, as the browser knows them. One that does not has no such days.
  const formats = {};
  const calendar = (name, month, day, style = 'numeric') => date => {
    try {
      const format = formats[name] ??= new Intl.DateTimeFormat('en-u-ca-' + name, { month: style, day: 'numeric' });
      if (format.resolvedOptions().calendar !== name) return false;
      const part = Object.fromEntries(format.formatToParts(date).map(p => [p.type, p.value]));
      return part.month === String(month) && part.day === String(day);
    } catch { return false; }
  };
  const lunar = (month, day) => calendar('chinese', month, day);
  // Browsers are a day out for the New Years of 2027 and 2030 (those new moons are within minutes of
  // midnight in Beijing), so these are written out. TO UPDATE after 2036.
  const lunarNewYear = dates('2026-2-17', '2027-2-6', '2028-1-26', '2029-2-13', '2030-2-3', '2031-1-23',
    '2032-2-11', '2033-1-31', '2034-2-19', '2035-2-8', '2036-1-28');
  const hebrew = (month, day) => calendar('hebrew', month, day, 'long');
  const islamic = (month, day) => calendar('islamic-umalqura', month, day);

  const GREETINGS = [
    [lasting(4, on(12, 31)), 'Happy New Year!', '新年快乐！'],
    // New Year's Eve and the six days after it.
    [lasting(7, after(-1, lunarNewYear)), 'Happy Lunar New Year!', '春节快乐！'],
    [after(14, lunarNewYear), 'Happy Lantern Festival!', '元宵节快乐！'],
    [on(2, 2), 'Happy Groundhog Day!', '土拨鼠日快乐！'],
    [on(2, 14), 'Happy Valentine’s Day!', '情人节快乐！'],
    [on(3, 8), 'Happy International Women’s Day!', '国际妇女节快乐！'],
    [on(3, 17), 'Happy St. Patrick’s Day!', '圣帕特里克节快乐！'],
    [on(3, 20), 'Happy Nowruz!', '诺鲁孜节快乐！'],
    [on(4, 1), 'Happy April Fools’ Day!', '愚人节快乐！'],
    [easter, 'Happy Easter!', '复活节快乐！'],
    [lasting(8, hebrew('Nisan', 15)), 'Happy Passover!', '逾越节快乐！'],
    [on(4, 22), 'Happy Earth Day!', '世界地球日快乐！'],
    [on(5, 1), 'Happy International Workers’ Day!', '五一劳动节快乐！'],
    [on(5, 4), 'May the 4th be with you!', '星球大战日快乐！'],
    [on(5, 5), 'Happy Cinco de Mayo!', '五月五日节快乐！'],
    [nth(2, SUN, 5), 'Happy Mother’s Day!', '母亲节快乐！'],
    [lunar(5, 5), 'Happy Dragon Boat Festival!', '端午安康！'],
    [on(6, 1), 'Happy Children’s Day!', '儿童节快乐！'],
    [nth(3, SUN, 6), 'Happy Father’s Day!', '父亲节快乐！'],
    [on(6, 19), 'Happy Juneteenth!', '六月节快乐！'],
    [on(7, 1), 'Happy Canada Day!', '加拿大国庆日快乐！'],
    [on(7, 4), 'Happy Fourth of July!', '美国独立日快乐！'],
    [on(7, 14), 'Happy Bastille Day!', '法国国庆日快乐！'],
    [lunar(7, 7), 'Happy Qixi Festival!', '七夕快乐！'],
    [nth(1, MON, 9), 'Happy Labor Day!', '美国劳动节快乐！'],
    [lasting(2, hebrew('Tishri', 1)), 'Happy Rosh Hashanah!', '犹太新年快乐！'],
    [lunar(8, 15), 'Happy Mid-Autumn Festival!', '中秋节快乐！'],
    [on(10, 1), 'Happy Chinese National Day!', '国庆节快乐！'],
    [lunar(9, 9), 'Happy Double Ninth Festival!', '重阳节快乐！'],
    [on(10, 31), 'Happy Halloween!', '万圣节快乐！'],
    // By the Hindu calendar, which browsers do not know. TO UPDATE after 2030.
    [dates('2026-11-8', '2027-10-29', '2028-10-17', '2029-11-5', '2030-10-26'), 'Happy Diwali!', '排灯节快乐！'],
    [nth(4, THU, 11), 'Happy Thanksgiving!', '感恩节快乐！'],
    [lasting(8, hebrew('Kislev', 25)), 'Happy Hanukkah!', '光明节快乐！'],
    [lasting(7, on(12, 20)), 'Merry Christmas!', '圣诞快乐！'],
    [lasting(7, on(12, 26)), 'Happy Kwanzaa!', '宽扎节快乐！'],
    [lasting(3, islamic(10, 1)), 'Eid Mubarak!', '开斋节快乐！'],
    [lasting(3, islamic(12, 10)), 'Eid Mubarak!', '宰牲节快乐！'],
  ];

  const LITTLE_DAYS = [
    [on(1, 2), 'World Introvert Day', '世界内向者日'],
    [on(1, 4), 'World Braille Day', '世界盲文日'],
    [on(1, 13), 'Rubber Ducky Day', '小黄鸭日'],
    [on(1, 18), 'Winnie the Pooh Day', '小熊维尼日'],
    [nth(3, MON, 1), 'Martin Luther King Jr. Day', '马丁·路德·金纪念日'],
    [on(1, 19), 'National Popcorn Day', '爆米花日'],
    [on(1, 20), 'Penguin Awareness Day', '关注企鹅日'],
    [on(1, 21), 'Squirrel Appreciation Day', '感恩松鼠日'],
    [on(1, 24), 'National Compliment Day', '赞美日'],
    [on(1, 28), 'International LEGO Day', '国际乐高日'],
    [on(1, 29), 'National Puzzle Day', '拼图日'],
    [on(2, 9), 'National Pizza Day', '披萨日'],
    [on(2, 11), 'the International Day of Women and Girls in Science', '妇女和女童参与科学国际日'],
    [on(2, 12), 'Darwin Day', '达尔文日'],
    [nth(3, MON, 2), 'Presidents’ Day', '美国总统日'],
    [on(2, 17), 'Random Acts of Kindness Day', '随手行善日'],
    [on(2, 20), 'Love Your Pet Day', '爱宠日'],
    [on(2, 26), 'Tell a Fairy Tale Day', '讲童话日'],
    [on(2, 27), 'International Polar Bear Day', '国际北极熊日'],
    [on(2, 29), 'Leap Day', '闰日'],
    [on(3, 3), 'World Wildlife Day', '世界野生动植物日'],
    [on(3, 10), 'Mario Day', '马力欧日'],
    [on(3, 14), 'Pi Day', '圆周率日'],
    [on(3, 20), 'the International Day of Happiness', '国际幸福日'],
    [on(3, 21), 'World Poetry Day', '世界诗歌日'],
    [on(3, 22), 'World Water Day', '世界水日'],
    [on(3, 23), 'World Meteorological Day', '世界气象日'],
    [on(3, 31), 'World Backup Day', '世界备份日'],
    [on(4, 7), 'World Health Day', '世界卫生日'],
    [on(4, 10), 'National Siblings Day', '兄弟姐妹日'],
    [on(4, 11), 'National Pet Day', '宠物日'],
    [on(4, 12), 'the International Day of Human Space Flight', '载人航天国际日'],
    [on(4, 15), 'World Art Day', '世界艺术日'],
    [on(4, 23), 'World Book Day', '世界读书日'],
    [on(4, 25), 'World Penguin Day', '世界企鹅日'],
    [on(4, 27), 'Morse Code Day', '摩尔斯电码日'],
    [on(4, 28), 'National Superhero Day', '超级英雄日'],
    [on(4, 29), 'International Dance Day', '国际舞蹈日'],
    [on(4, 30), 'International Jazz Day', '国际爵士乐日'],
    [on(5, 18), 'International Museum Day', '国际博物馆日'],
    [on(5, 20), 'World Bee Day', '世界蜜蜂日'],
    [on(5, 21), 'International Tea Day', '国际茶日'],
    [on(5, 23), 'World Turtle Day', '世界龟鳖日'],
    [on(5, 25), 'Towel Day', '毛巾日'],
    [nth(-1, MON, 5), 'Memorial Day', '美国阵亡将士纪念日'],
    [on(6, 3), 'World Bicycle Day', '世界自行车日'],
    [on(6, 5), 'World Environment Day', '世界环境日'],
    [on(6, 8), 'World Oceans Day', '世界海洋日'],
    [on(6, 14), 'Flag Day', '美国国旗日'],
    [on(6, 18), 'International Sushi Day', '国际寿司日'],
    [on(6, 21), 'World Giraffe Day', '世界长颈鹿日'],
    [on(6, 23), 'Olympic Day', '国际奥林匹克日'],
    [on(6, 29), 'National Camera Day', '相机日'],
    [on(6, 30), 'Asteroid Day', '国际小行星日'],
    [on(7, 2), 'World UFO Day', '世界 UFO 日'],
    [on(7, 7), 'World Chocolate Day', '世界巧克力日'],
    [on(7, 17), 'World Emoji Day', '世界表情符号日'],
    [on(7, 20), 'International Chess Day', '国际象棋日'],
    [on(7, 22), 'Pi Approximation Day', '圆周率近似日'],
    [on(7, 29), 'International Tiger Day', '全球老虎日'],
    [on(7, 30), 'the International Day of Friendship', '国际友谊日'],
    [on(8, 8), 'International Cat Day', '国际猫咪日'],
    [on(8, 10), 'World Lion Day', '世界狮子日'],
    [on(8, 12), 'World Elephant Day', '世界大象日'],
    [on(8, 13), 'International Left-Handers Day', '国际左撇子日'],
    [on(8, 19), 'World Photography Day', '世界摄影日'],
    [on(8, 26), 'International Dog Day', '国际狗狗日'],
    [on(9, 12), 'National Video Games Day', '电子游戏日'],
    [dayOfYear(256), 'Programmers’ Day', '程序员节'],
    [on(9, 16), 'World Ozone Day', '国际臭氧层保护日'],
    [on(9, 19), 'Talk Like a Pirate Day', '学海盗说话日'],
    [on(9, 21), 'the International Day of Peace', '国际和平日'],
    [on(9, 22), 'Hobbit Day', '霍比特人日'],
    [on(9, 27), 'World Tourism Day', '世界旅游日'],
    [on(9, 30), 'International Translation Day', '国际翻译日'],
    [on(10, 1), 'International Coffee Day', '国际咖啡日'],
    [on(10, 4), 'World Animal Day', '世界动物日'],
    [on(10, 5), 'World Teachers’ Day', '世界教师日'],
    [on(10, 8), 'World Octopus Day', '世界章鱼日'],
    [on(10, 9), 'World Post Day', '世界邮政日'],
    [on(10, 10), 'World Mental Health Day', '世界精神卫生日'],
    [nth(2, MON, 10), 'Indigenous Peoples’ Day', '美国原住民日'],
    [nth(2, TUE, 10), 'Ada Lovelace Day', '阿达·洛芙莱斯日'],
    [on(10, 16), 'World Food Day', '世界粮食日'],
    [on(10, 20), 'International Sloth Day', '国际树懒日'],
    [on(10, 21), 'Back to the Future Day', '回到未来日'],
    [on(10, 22), 'International Caps Lock Day', '国际大写锁定键日'],
    [on(10, 23), 'Mole Day', '摩尔日'],
    [on(10, 25), 'World Pasta Day', '世界意面日'],
    [on(10, 29), 'International Internet Day', '国际互联网日'],
    [on(11, 1), 'World Vegan Day', '世界纯素食日'],
    [on(11, 3), 'National Sandwich Day', '三明治日'],
    [on(11, 8), 'National STEM Day', '美国 STEM 日'],
    [on(11, 10), 'World Science Day', '世界科学日'],
    [on(11, 11), 'Veterans Day', '美国退伍军人节'],
    [on(11, 11), 'Singles’ Day', '光棍节'],
    [on(11, 13), 'World Kindness Day', '世界友善日'],
    [nth(3, THU, 11), 'World Philosophy Day', '世界哲学日'],
    [on(11, 21), 'World Hello Day', '世界问候日'],
    [after(1, nth(4, THU, 11)), 'Black Friday', '黑色星期五'],
    [after(4, nth(4, THU, 11)), 'Cyber Monday', '网络星期一'],
    [on(11, 30), 'Computer Security Day', '计算机安全日'],
    [on(12, 4), 'National Cookie Day', '曲奇日'],
    [on(12, 5), 'International Ninja Day', '国际忍者日'],
    [on(12, 10), 'Human Rights Day', '世界人权日'],
    [on(12, 11), 'International Mountain Day', '国际山岳日'],
    [on(12, 14), 'Monkey Day', '猴子日'],
    [on(12, 21), 'National Crossword Puzzle Day', '填字游戏日'],
    [on(12, 22), 'National Mathematics Day in India', '印度国家数学日'],
    [on(12, 23), 'Festivus', '费斯蒂武斯节'],
  ];

  const SEASONS = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
  const asked = ['localhost', '127.0.0.1', ''].includes(location.hostname)
    && /^(\d{4})-(\d\d?)-(\d\d?)$/.exec(new URLSearchParams(location.search).get('day') || '');

  // Today's lines for a season of the page: the great days first. Each line is three pieces of
  // text, and the middle one is written in green.
  globalThis.holidays = (season, when = asked ? new Date(asked[1], asked[2] - 1, asked[3]) : new Date()) => {
    const date = shift(when, 0);
    if (SEASONS[date.getMonth()] !== season) return [];
    const today = list => list.filter(([rule]) => rule(date));
    return [
      ...today(GREETINGS).map(([, en, zh]) => ({ en: ['', en, ''], zh: ['', zh, ''] })),
      ...today(LITTLE_DAYS).map(([, en, zh]) => ({ en: ['Do you know that today is ', en, '?'], zh: ['你知道吗？今天是', zh, '。'] })),
    ];
  };
})();
