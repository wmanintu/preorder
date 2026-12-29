<script setup>
// "PREORDER" drawn in square pixels, as wide as its container. Letters are 5 × 6.
const glyphs = {
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....'],
  R: ['####.', '#...#', '#...#', '####.', '#..#.', '#...#'],
  E: ['#####', '#....', '####.', '#....', '#....', '#####'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '####.'],
}
const word = 'PREORDER'
// One path of 1 × 1 squares; runs are joined so no hairlines show between them.
const path = [...word]
  .flatMap((letter, i) =>
    glyphs[letter].flatMap((row, y) => [...row.matchAll(/#+/g)].map((run) => `M${i * 6 + run.index} ${y}h${run[0].length}v1.02h-${run[0].length}z`)),
  )
  .join('')
</script>

<template>
  <svg :viewBox="`0 0 ${word.length * 6 - 1} 6.02`" fill="currentColor" role="img" aria-label="Preorder"><path :d="path" /></svg>
</template>
