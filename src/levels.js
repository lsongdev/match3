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
];
