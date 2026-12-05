/* Connections between pages, for the Dive In sky: [page, page, what they share].
   Each label names the idea the two pages have in common. Pairs where one page already links to the other in
   its text are included (marked "linked"). Pages are named by file, without ".html". */
export const LINKS = [
  // binary, parity and finding the odd one out
  ['poisoned-bottles', 'tower-of-hanoi', 'Both solved by counting in binary'],
  ['josephus', 'nim', 'Write it in binary and the answer appears'],
  ['tower-of-hanoi', 'josephus', 'A binary pattern hidden in the moves'],
  ['poisoned-bottles', 'twelve-coins', 'Find the odd one out in a few tests'],
  ['impossible-escape', 'poisoned-bottles', 'Binary positions encode the answer'],
  ['impossible-escape', 'prisoners', 'Prisoners saved by a shared plan'],
  ['lockers', 'water-jugs', 'Divisors decide the answer'],
  ['lockers', 'connections', 'Numbers that share a property'],
  // logic and possible worlds
  ['two-guards', 'blue-eyes', 'Reasoning over every possible world'],
  ['zebra', 'eth', 'A logic grid is a 3-SAT formula', 'linked'],
  ['river-crossing', 'eth', 'A search puzzle written as 3-SAT', 'linked'],
  ['zebra', 'twelve-coins', 'Clues that rule out possibilities'],
  // search, routes and graphs
  ['river-crossing', 'water-jugs', 'A puzzle as a path through its states', 'linked'],
  ['river-crossing', 'bridge-torch', 'Get everyone across in the fewest trips'],
  ['river-crossing', 'konigsberg', 'A puzzle drawn as dots and lines'],
  ['tsp-forecast', 'konigsberg', 'Routes through a graph, from Euler on', 'linked'],
  ['tsp-forecast', 'eth', 'How fast can exact search be?', 'linked'],
  ['tsp-forecast', 'tensor-analysis', 'Tours summed with a tensor train', 'linked'],
  ['eight-queens', 'queens-tiling', 'Queens that must not attack'],
  ['math-scramble', 'math-scramble-3d', 'The same pieces, one more dimension'],
  ['math-scramble', 'connections', 'Number puzzles against the clock'],
  // chance that fools you
  ['monty-hall', 'prisoners', 'Odds much better than they look'],
  ['campsite', 'prisoners', 'Strategies whose odds come from e'],
  ['intransitive-dice', 'simpsons-paradox', 'Comparisons that do not add up'],
  ['simpsons-paradox', 'braess', 'Every part improves, the whole gets worse'],
  ['monty-hall', 'intransitive-dice', 'Play it and the odds surprise you'],
  ['buffons-needle', 'remix-sphere', 'Random points and geometry'],
  ['buffons-needle', 'circles', 'Where π comes from'],
  // arithmetic and infinity
  ['missing-dollar', 'potato-paradox', 'Arithmetic that tricks you'],
  ['wine-water', 'potato-paradox', 'Mixtures with a surprising balance'],
  ['zeno', 'coastline', 'Infinitely many ever-smaller steps'],
  ['coastline', 'optimal-channel-networks', 'Fractals in rivers and coasts'],
  ['coastline', 'rivers-all-the-way-down', 'Self-similar at every scale'],
  ['game-of-life', 'way-of-incompleteness', 'Simple rules, undecidable futures'],
  // big problems and AI
  ['riemann', 'eth', 'Famous conjectures claimed with AI', 'linked'],
  ['riemann', 'blowup', 'Both $1M Millennium Prize problems', 'linked'],
  ['riemann', 'way-of-claude', 'The model behind the claimed proof'],
  ['riemann', 'way-of-seven-symbols', 'Complex numbers doing real work'],
  ['riemann', 'tsp-forecast', 'Old records, new attacks'],
  ['way-of-incompleteness', 'way-of-seven-symbols', 'Mathematics, one chapter at a time'],
  // physics and quantum
  ['delayed-choice', 'photosynthesis-quantum', 'Quantum interference'],
  ['delayed-choice', 'way-of-the-unlost', 'What physics does with information'],
  ['cosmic-ladder', 'image-log', 'Measuring faint and faraway things'],
  ['circles', 'way-of-seven-symbols', 'π, e and the circle'],
  ['chladni', 'rivers-all-the-way-down', 'Patterns you can hear'],
  // fluids
  ['wine-water', 'way-of-water', 'Mixing by stirring'],
  ['way-of-water', 'navier-stokes-demo', 'Why stirring mixes'],
  ['navier-stokes-demo', 'blowup', 'The same equations: Navier–Stokes', 'linked'],
  ['navier-stokes-demo', 'navier-stokes-3d-demo', 'A live fluid solver, in 2D and 3D'],
  ['vortex-shedding', 'dimensionless', 'The Strouhal number: how often swirls shed', 'linked'],
  ['vortex-shedding', 'navier-stokes-demo', 'Swirls peeling off in a flow'],
  ['dimensionless', 'tensor-analysis', 'Einstein notation and tensors'],
  ['navier-stokes-demo', 'tensor-analysis', 'Spin and stretch: two halves of a tensor'],
  ['votes-as-rain', 'navier-stokes-demo', 'Data carried by a fluid'],
  ['remix-camouflage', 'remix-sphere', 'DataGenetics remixes'],
  ['eight-queens', 'impossible-escape', 'DataGenetics remixes'],
  // tensors and forecasts
  ['tensor-analysis', 'climate-tensor-ops', 'Data as a tensor'],
  ['climate-tensor-ops', 'ensemble-methods', 'Weather stored as a cube'],
  ['ensemble-methods', 'wind-twin', 'Real weather forecasts'],
  ['rivers-all-the-way-down', 'image-log', 'A logarithm reveals the structure'],
  // water and Colorado
  ['wind-twin', 'peak-finder-v3', 'Naming the Front Range peaks', 'linked'],
  ['reservoir-optimization-complete', 'reservoir-optimization-moo', 'The same reservoir, more goals'],
  ['hydrograph-synth', 'optimal-channel-networks', 'Rain running down a river network'],
  // the kids' games
  ['kg-race', 'kg-hop', 'Clay worlds made in Blender'],
  ['kg-rocket', 'math-scramble', 'Counting as a game'],
  ['kg-maze', 'kg-berry', 'A maze to find your way through'],
  ['kg-tower', 'kg-party', 'Counting up as you play'],
['kg-wish', 'delayed-choice', 'Quantum chance you can play with'],
];
