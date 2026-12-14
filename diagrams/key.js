/* A dichotomous key to the site, like a field guide's key to wildflowers: each couplet offers two statements, a and b;
   pick the one that fits and follow it, until a single page is left. The key is a binary tree:
   a couplet is [statement a, next a, statement b, next b], where next is another couplet or a page's href.
   Every page in catalog.js keys out exactly once; missing() reports any that the key doesn't reach. */

const C = (a, na, b, nb) => ({ a, na, b, nb });

export const KEY = C(
  'You want to play: there is a goal, a score or a win.',
  C('It is for a kid, or the kid in you.',
    C('Show me the whole shelf of his games.', '/kiddos-games.html',
      'Pick one game.',
      C('Steer a critter or a craft around a world.',
        C('On the ground or on the water.',
          C('Race karts round a park, over hills and through a loop.', '/kg-race.html',
            'Find your way: a garden or a dark maze.',
            C('A hedgehog eats berries and dodges beetles.', '/kg-berry.html',
              'A firefly finds its jar before the lantern runs out.', '/kg-maze.html')),
          'In the air.',
          C('Run and jump across floating islands.', '/kg-hop.html', 'Fly a rocket through the ring with the answer.', '/kg-rocket.html')),
        'Tap at the right moment, or take turns.',
        C('Tap at the right moment.',
          C('Throw water balloons at floating critters.', '/kg-splash.html', 'Drop a block, or toss a coin.', C('Drop swinging blocks to stack a tall tower.', '/kg-tower.html', 'Toss a wish coin when a fountain is tallest.', '/kg-wish.html')),
          'Roll a die, take turns and play mini-games.', '/kg-party.html'))),
    'It is a puzzle for a grown-up brain.',
    C('Chess queens are involved.',
      C('The classic: eight queens, and no two may attack.', '/eight-queens.html',
        'An olympiad tiling problem with one extra rule and a high score to beat.', '/queens-tiling.html'),
      'No queens.',
      C('Numbers and equations are the pieces.',
        C('Find four numbers that share a secret property.', '/connections.html',
          'Build crossing equations from a pile of tiles.',
          C('On a flat board.', '/math-scramble.html', 'In three dimensions.', '/math-scramble-3d.html')),
        'There is a story: a map to walk, a warden to outwit, or a broken copy to mend.',
        C('You walk across a city of bridges.', '/konigsberg.html',
          'You have to beat a warden or the odds.',
          C('One coin flip has to carry a message.', '/impossible-escape.html',
            'Two damaged copies and one costly repair.', '/two-halves.html'))))),
  'You want to look, read or poke at an idea.',
  C('You want something useful today: weather, water, mountains, plans.',
    C('It is about what is outside right now.',
      C('Point your phone at the mountains.', '/peak-finder-v3.html',
        'You want a map or a classroom.',
        C('A map: the wind, forecast and radar where you are.', '/wind-twin.html',
          'You teach, and want these pages in your course.', '/lti.html')),
      'It is about planning a reservoir.',
      C('Four optimizers and one tradeoff curve.', '/reservoir-optimization-complete.html',
        'Four goals at once, on parallel coordinates.', '/reservoir-optimization-moo.html')),
    'You want to understand something.',
    C('You want a long read: a short book, in chapters.',
      C('About water and how stirring mixes it.', '/way-of-water.html',
        'About math, minds or the universe.',
        C('Mathematics and logic.',
          C('Gödel, and what can never be proved.', '/way-of-incompleteness.html',
            'One line of mathematics, a symbol at a time.', '/way-of-seven-symbols.html'),
          'Physics or machines.',
          C('Black holes, and whether they destroy information.', '/way-of-the-unlost.html',
            'How a language model works, written by one.', '/way-of-claude.html'))),
      'You want one page with things to drag, press and watch.',
      C('Water, air or some other fluid is moving.',
        C('Rivers, rain and weather.',
          C('Rivers and floods.',
            C('Rain becoming a flood curve, which you can hear.', '/hydrograph-synth.html',
              'The shape of a river network.',
              C('Why river networks branch the way they do.', '/optimal-channel-networks.html',
                'A branching network, its logarithm, and the scale you can hear.', '/rivers-all-the-way-down.html')),
            'Weather and climate data.',
            C('One forecast run a hundred times.', '/ensemble-methods.html',
              'Climate data as a cube of numbers.', '/climate-tensor-ops.html')),
          'The fluid itself: stirring, swirling, mixing.',
          C('You stir it or pull it yourself.',
            C('Drag through a flat fluid.', '/navier-stokes-demo.html',
              'Pull out the wall between two fluids, in 3D.', '/navier-stokes-3d-demo.html'),
            'You watch, measure or wonder.',
            C('Birds and posts shedding swirls.', '/vortex-shedding.html',
              'Something stranger.',
              C('The numbers that matter, and why they have no units.', '/dimensionless.html',
                'Something stranger still.',
                C('An unsolved question: can a smooth flow reach infinite speed?', '/blowup.html',
                  'Election votes falling like rain and mixing.', '/votes-as-rain.html'))))),
        'No fluid needed.',
        C('Chance and randomness.',
          C('Dice that beat each other in a circle.', '/intransitive-dice.html',
            'Random points, needles or patients.',
            C('Picking a random point inside a ball.', '/remix-sphere.html',
              'Needles or patients.',
              C('Dropping needles on a floor to measure π.', '/buffons-needle.html',
                'A treatment that wins in every group and loses overall.', '/simpsons-paradox.html'))),
          'Things that happen for certain.',
          C('Out in the world: the sky, sound, plants, animals.',
            C('Way up: how far away the stars are.', '/cosmic-ladder.html',
              'Down here.',
              C('Traffic: a new road that makes every trip slower.', '/braess.html',
                'Something smaller: quantum, living things, or sound.',
              C('Weird quantum business — does the future touch the past?', '/delayed-choice.html',
                'Living things, or sound.',
                C('Living things.',
                  C('Plants catching light, quantum style.', '/photosynthesis-quantum.html',
                    'Dragonflies sneaking up on their prey.', '/remix-camouflage.html'),
                  'Sound: a ringing plate, or music taken apart.',
                  C('A ringing metal plate and dancing sand.', '/chladni.html',
                    'Twenty-eight tracks built from code, with a tour of what to listen for.', '/tour.html'))))),
            'Inside mathematics.',
            C('A number trick or riddle with a lesson hiding inside.',
              C('Pure deduction, with no arithmetic.',
                C('Asking and deducing.',
                  C('From a list of clues: who keeps the zebra?', '/zebra.html',
                    'From what other people know, or say.',
                    C('From one question put to a liar or a truth-teller.', '/two-guards.html',
                      'From a visitor who tells an island what it already knows.', '/blue-eyes.html')),
                  'By moving things about.',
                  C('Stacks and piles.',
                    C('A tower of disks to shift.', '/tower-of-hanoi.html',
                      'Piles of stones, and the last one wins.', '/nim.html'),
                    'Getting across a river or a bridge.',
                    C('A wolf, a goat and a cabbage to ferry.', '/river-crossing.html',
                      'Four walkers, one torch and a narrow bridge.', '/bridge-torch.html'))),
              'Numbers do the work.',
              C('Money or luck is at stake.',
                C('A dollar that vanishes from a hotel bill.', '/missing-dollar.html',
                  'Luck, and when to act on it.',
                  C('One pick and no going back: the best campsite on a river.', '/campsite.html',
                    'Doors and boxes.',
                    C('Three doors, one car and a helpful host.', '/monty-hall.html',
                      'A hundred boxes and a hundred prisoners.', '/prisoners.html'))),
                'Something to pour, flip or taste.',
                C('Pouring.',
                  C('Two jugs and an exact measure of water.', '/water-jugs.html',
                    'Two glasses, one of wine and one of water.', '/wine-water.html'),
                  'Doors or bottles.',
                  C('Doors and circles.',
                    C('A hallway of a hundred lockers.', '/lockers.html',
                      'People in a ring, every second one stepping out.', '/josephus.html'),
                    'Finding the odd one out.',
                    C('A thousand bottles, one of them poisoned.', '/poisoned-bottles.html',
                      'Twelve coins, one fake, and a balance.', '/twelve-coins.html'))))),
              'A serious idea to build up.',
              C('Tensors, or how fast a computer can solve a puzzle.',
                C('What a tensor really is.', '/tensor-analysis.html',
                  'A famous open problem: puzzles, matrices, travel, points or primes.',
                  C('How fast a computer can search, or multiply.',
                    C('Whether brute force is the best a computer can do.', '/eth.html',
                      'How fast two matrices can be multiplied.', '/matrix-multiplication.html'),
                    'The traveling salesman, points on a page, or Riemann’s primes.',
                    C('Travel, or points on a page.',
                      C('A forecast: the traveling salesman falls next.', '/tsp-forecast.html',
                        'How many pairs of points can be exactly one apart.', '/unit-distance.html'),
                      'Riemann’s 1859 guess about the primes.',
                      C('The guess, the zeros, and a claimed proof.', '/riemann.html',
                        'The claimed Lean proof itself, read in plain English.', '/riemann-in-english.html')))),
                'Pictures, circles or patterns.',
                C('A pattern you can draw yourself, the traditional way.',
                  C('Woven cords: Celtic knots on a grid of dots.',
                    C('Draw your own knot.', '/celtic-knots.html', 'A game or a puzzle made of knots.',
                      C('Turn a knot into one single cord.', '/onecord.html', 'Walk a maze that is secretly a knot.', '/knot-maze.html')),
                    'Stars, or seeds.',
                    C('Stars and tiles.',
                      C('Islamic star patterns grown from a tiling.', '/star-patterns.html', 'Paint your own, copied by symmetry across a wall.', '/kaleidoscope.html'),
                      'Seeds, or the golden ratio itself.',
                      C('Seeds packed in a sunflower by the golden angle.', '/sunflower.html', 'The golden ratio: one cut, a spiral, and the Dive In orbs.', '/golden-ratio.html'))),
                  'Something else to look at.',
                C('The logarithm of a picture.', '/image-log.html',
                  'Circles, cells, or a sum that never ends.',
                  C('One circle, and everything it secretly runs.', '/circles.html',
                    'Cells, sums or coastlines.',
                    C('Cells on a grid that live and die by three rules.', '/game-of-life.html',
                      'Something that changes size the closer you look.',
                      C('A coast that gets longer the shorter your ruler.', '/coastline.html',
                        'Something that shrinks forever and still ends.',
                        C('Achilles chasing a tortoise.', '/zeno.html',
                          'Potatoes that dry out and halve their weight.', '/potato-paradox.html'))))))))))))));

/* number the couplets the way a printed key does: depth first, a's branch before b's */
export function number(root) {
  const list = []; (function walk(n) { if (typeof n === 'string') return; n.id = list.length + 1; list.push(n); walk(n.na); walk(n.nb); })(root);
  return list;
}
export function leaves(n, out = []) { if (typeof n === 'string') out.push(n); else { leaves(n.na, out); leaves(n.nb, out); } return out; }
export function missing(catalog, root = KEY) {
  const got = leaves(root), have = new Set(got);
  return { notInKey: catalog.map(e => e.href).filter(h => !have.has(h)), notInCatalog: got.filter(h => !catalog.some(e => e.href === h)),
    twice: got.filter((h, i) => got.indexOf(h) !== i) };
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
function whenCatalog() { return new Promise(ok => { (function t() { if (window.FTA_CATALOG && window.FTA_THUMBS) ok(); else setTimeout(t, 40); })(); }); }

export default async function (fig) {
  const list = number(KEY);
  await whenCatalog();
  const cat = window.FTA_CATALOG, find = h => cat.find(e => e.href === h);
  const gap = missing(cat);
  if (gap.notInKey.length || gap.notInCatalog.length || gap.twice.length) console.error('Dichotomous key and catalog disagree', gap);

  const box = document.createElement('div'); box.className = 'dkey';
  fig.insertBefore(box, fig.querySelector('figcaption'));
  const full = document.createElement('details'); full.className = 'dkey-full';
  full.innerHTML = '<summary>See the whole key, the way a field guide prints it</summary>' + printed();
  fig.parentNode.insertBefore(full, fig.nextSibling);

  /* the path is a string of a's and b's, kept in the address, so Back works and a result can be shared */
  const read = () => (location.hash.match(/^#key=([ab]*)$/) || [, ''])[1];
  function walk(path) { let n = KEY; const steps = []; for (const c of path) { if (typeof n === 'string') break; steps.push([n, c]); n = c === 'a' ? n.na : n.nb; } return { n, steps }; }
  function go(path) { history.pushState(null, '', path ? '#key=' + path : location.pathname); draw(path); }
  function draw(path) {
    const { n, steps } = walk(path);
    const trail = steps.map(([c, s], i) => `<li><button type="button" class="dkey-crumb" data-p="${path.slice(0, i)}"><b>${c.id}${s}</b> ${esc(s === 'a' ? c.a : c.b)}</button></li>`).join('');
    let body;
    if (typeof n === 'string') {
      const e = find(n);
      body = `<p class="dkey-done">Keyed out in ${steps.length} ${steps.length === 1 ? 'step' : 'steps'}.</p>` + (e ? `<ul class="cards"><li><a class="card${e.kids ? ' kids' : ''}" href="${e.href}"><svg class="thumb" viewBox="0 0 320 180" aria-hidden="true">${window.FTA_THUMBS[e.thumb] ? window.FTA_THUMBS[e.thumb]() : ''}</svg><div class="txt"><b>${esc(e.title)}</b><span>${esc(e.blurb)}</span></div></a></li></ul>` : `<p><a href="${n}">${n}</a></p>`);
    } else {
      body = `<p class="dkey-n" id="dkey-q">Couplet ${n.id}</p><div class="dkey-ab" role="group" aria-labelledby="dkey-q">` +
        ['a', 'b'].map(s => `<button type="button" class="dkey-opt" data-p="${path + s}"><b>${n.id}${s}</b><span>${esc(n[s])}</span></button>`).join('') + '</div>';
    }
    box.innerHTML = (steps.length ? `<ol class="dkey-trail" aria-label="Your answers so far">${trail}</ol>` : '') + body +
      (path ? '<p class="dkey-tools"><button type="button" class="btn" data-p="' + path.slice(0, -1) + '">Back one</button> <button type="button" class="btn" data-p="">Start over</button></p>' : '');
    box.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { go(b.getAttribute('data-p')); box.querySelector('.dkey-opt, .card')?.focus({ preventScroll: true }); }));
  }
  function printed() {
    const line = (n, s) => { const nx = s === 'a' ? n.na : n.nb, e = typeof nx === 'string' ? find(nx) : null;
      return `<li><b>${n.id}${s}.</b> ${esc(n[s])} <span class="dkey-to">${typeof nx === 'string' ? `<a href="${nx}">${esc(e ? e.title : nx)}</a>` : 'go to ' + nx.id}</span></li>`; };
    return '<ol class="dkey-print">' + list.map(n => line(n, 'a') + line(n, 'b')).join('') + '</ol>';
  }
  addEventListener('popstate', () => draw(read()));
  draw(read());
}
