export const levels = [
  { width: 7, height: 7, colors: 5, moves: 20, target: 1200 },
  { width: 8, height: 8, colors: 5, moves: 22, target: 1500, collect:[{color:0,target:15}] },
  { width: 8, height: 8, colors: 6, moves: 25, target: 2000, collect:[{color:2,target:15},{color:3,target:15}] },
  { width: 9, height: 9, colors: 6, moves: 27, target: 2800 },
  { width: 8, height: 8, colors: 5, moves: 25, target: 3000, collect:[{color:4,target:30}] },
  { width: 9, height: 9, colors: 6, moves: 30, target: 3500, collect:[{color:0,target:25},{color:1,target:25}] },
  { width:8,height:8,colors:5,moves:25,target:1600,layout:[
    '........','........','..iiii..','..iIIi..','..iIIi..','..iiii..','........','........'] },
  { width:8,height:8,colors:5,moves:28,target:1700,layout:[
    '........','........','..c..c..','...CC...','...CC...','..c..c..','........','........'] },
  { width:8,height:8,colors:5,moves:30,target:1800,tools:{bomb:2,hammer:4},layout:[
    '........','........','..s..s..','........','........','..s..s..','........','........'] },
  { width:9,height:9,colors:5,moves:26,target:1900,layout:[
    '##.....##','#.......#','.........','.........','....#....','.........','.........','#.......#','##.....##'] },
  { width:9,height:9,colors:5,moves:32,target:2500,tools:{bomb:2,hammer:4},layout:[
    '#.......#','.........','..i.I.i..','..c...c..','....#....','..s...s..','..i.I.i..','.........','#.......#'] },
  { width:9,height:9,colors:6,moves:36,target:2900,tools:{bomb:3,hammer:4},layout:[
    '##.....##','#..i.i..#','..c...c..','...s.s...','..I.#.I..','...s.s...','..C...C..','#..i.i..#','##.....##'] },
  // 13–16: collection routes and terrain, with room to make specials.
  { width:8,height:8,colors:5,moves:27,target:2500,collect:[{color:1,target:22}],layout:[
    '........','........','..ii....','..iI....','....Ii..','....ii..','........','........'] },
  { width:9,height:9,colors:5,moves:28,target:2750,collect:[{color:0,target:25},{color:2,target:25}],layout:[
    '##.....##','#.......#','.........','...#.#...','.........','...#.#...','.........','#.......#','##.....##'] },
  { width:8,height:8,colors:5,moves:29,target:3000,collect:[{color:3,target:24}],layout:[
    '........','........','..c..c..','..C..C..','..C..C..','..c..c..','........','........'] },
  { width:9,height:9,colors:5,moves:30,target:3300,tools:{bomb:2,hammer:4},layout:[
    '.........','...iii...','...iIi...','.........','..s...s..','.........','...iIi...','...iii...','.........'] },
  // 17–20: more deliberate routes around holes, crates, and stone.
  { width:9,height:9,colors:6,moves:35,target:2050,collect:[{color:4,target:20},{color:5,target:20}],tools:{bomb:2,hammer:4},layout:[
    '##.....##','#.......#','.........','.........','..#...#..','.........','.........','#.......#','##.....##'] },
  { width:9,height:9,colors:5,moves:30,target:3600,collect:[{color:2,target:26}],layout:[
    '.........','..i...i..','..ic.ci..','...C.C...','....#....','...C.C...','..ic.ci..','..i...i..','.........'] },
  { width:8,height:8,colors:5,moves:30,target:3400,tools:{bomb:4,hammer:3},layout:[
    '#......#','........','..ss....','..sC....','....Cs..','....ss..','........','#......#'] },
  { width:9,height:9,colors:6,moves:35,target:3000,collect:[{color:1,target:26}],tools:{bomb:3,hammer:4},layout:[
    '##.....##','#.......#','..i.I.i..','...c.c...','..s.#.s..','...c.c...','..i.I.i..','#.......#','##.....##'] },
  // 21–24: tighter move budgets and layered objectives.
  { width:8,height:8,colors:5,moves:27,target:2900,collect:[{color:0,target:27},{color:3,target:27}],layout:[
    '........','........','...##...','........','........','...##...','........','........'] },
  { width:9,height:9,colors:6,moves:34,target:3450,collect:[{color:5,target:27}],tools:{bomb:2,hammer:4},layout:[
    '##.....##','#.i...i.#','..I.c.I..','...C.C...','..c...c..','...C.C...','..I.c.I..','#.i...i.#','##.....##'] },
  { width:9,height:9,colors:5,moves:29,target:4550,collect:[{color:4,target:31}],tools:{bomb:4,hammer:4},layout:[
    '#.......#','.........','..s...s..','..si.is..','....#....','..Ci.iC..','..I...I..','.........','#.......#'] },
  { width:9,height:9,colors:6,moves:37,target:3850,collect:[{color:0,target:26},{color:5,target:26}],tools:{bomb:4,hammer:5},layout:[
    '##.....##','#.......#','..i.I.i..','..sC.Cs..','....#....','..sC.Cs..','..i.I.i..','#.......#','##.....##'] },
];
