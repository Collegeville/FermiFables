// FermiFables: a daily estimation puzzle. About how many? Every wrong choice is a slip people really make.
// Built on FablesCore: this file supplies the settings, the puzzle renderer and the checker.

(function () {
  const LETTERS = ['A', 'B', 'C', 'D'];

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'onclick') node.addEventListener('click', v);
      else if (k === 'disabled') node.disabled = true;
      else node.setAttribute(k, v);
    }
    for (const c of children.flat()) if (c != null && c !== false) node.append(c);
    return node;
  }

  function render(puzzle, area, play) {
    area.append(
      el('p', { class: 'fe-prompt' }, puzzle.prompt),
      el('ul', { class: 'fe-options', 'aria-label': 'Four choices, smallest first' }, puzzle.choices.map((text, i) => {
        const tried = play.answers.includes(i);
        const reveal = play.done && i === puzzle.answer;
        return el('li', {}, el('button', {
          type: 'button',
          class: ['fe-option', reveal && 'is-answer', tried && !reveal && 'tried'].filter(Boolean).join(' '),
          disabled: play.done || tried,
          'aria-label': `Choice ${LETTERS[i]}: ${text}${reveal ? ', the answer' : tried ? ', already tried' : ''}`,
          onclick: () => play.submit(i),
        }, el('span', { class: 'fe-letter', 'aria-hidden': 'true' }, LETTERS[i]), el('span', { class: 'fe-text' }, text)));
      })));
  }

  Fables.start({
    game: {
      id: 'fermifables',
      name: 'FermiFables',
      tagline: 'About how many? Estimate it to the nearest power of ten',
      icon: 'icons/icon.svg',
      color: '#5f6b0e',
      colorDark: '#d9e57a',
      year: 2026,
      maxAttempts: 2,
      url: 'https://collegeville.github.io/FermiFables/',
      feedbackUrl: 'https://github.com/Collegeville/FermiFables/issues/new?title=Puzzle%20{id}%20({serial})', // problem reports, from every puzzle
      version: window.FERMIFABLES_BANK.version, // stamped by the publish; none when opened from disk
      conceptLabels: {
        everyday: 'Everyday quantities',
        time: 'Time and work',
        data: 'Data and computing',
        money: 'Money',
        science: 'Science sizes',
        mixed: 'Mixed',
      },
      help: `
        <h2>How to play</h2>
        <p>Each day brings one "about how many" question, with four choices that are powers of ten, smallest first. One is right. Each of the other three is exactly what a common slip gives: a missing unit conversion, bits for bytes, a day for a year, an area treated like a length.</p>
        <p>You get two tries. Afterwards you see the chain of rough steps, which slip led to each wrong choice, a one-line moral, and the source of every fact used.</p>
        <p>"About" means the nearest power of ten on a log scale: the halfway point between 10 and 100 is about 32, so 40 rounds up to 100. Every answer was worked out at the low and the high end of each fact, and a puzzle is used only if the whole range rounds to the same power of ten.</p>
        <p>FermiFables is part of the Fables family of games, which keep people sharp at the skills AI now does quickly, so they can still judge its work.</p>`,
      about: `
        <h2>Why these puzzles</h2>
        <p>FermiFables is a daily estimation puzzle, named for the physicist Enrico Fermi, who was known for getting good answers from a few rough numbers. Each puzzle asks "about how many" or "about how long", and the wrong choices are exactly what common slips produce.</p>
        <h2>Why now</h2>
        <p>AI tools give numbers with confidence. A quick estimate, right to a power of ten, is the fastest way to tell whether a number is plausible before you rely on it.</p>
        <h2>What you'll learn</h2>
        <ol>
          <li><strong>Units:</strong> write the unit next to every number, and the missing conversion shows itself.</li>
          <li><strong>Time:</strong> per minute, per day and per year differ by factors of 60, 24 and 365.</li>
          <li><strong>Data:</strong> bytes and bits differ by 8; kilo, mega, giga and tera by 1,000 each.</li>
          <li><strong>Areas:</strong> areas convert by the square of the length factor.</li>
          <li><strong>Work:</strong> shared work divides, work in sequence adds, and nothing happens all at once.</li>
          <li><strong>Scale:</strong> small amounts times many people or many days make very large totals.</li>
        </ol>
        <h2>Sources</h2>
        <p>The method follows Fermi's own and Lawrence Weinstein and John A. Adam's <em>Guesstimation</em> (Princeton University Press, 2008). Every fact comes from a public source, shown after each puzzle.</p>`,
    },

    bank: window.FERMIFABLES_BANK,
    render,
    check(puzzle, answer) {
      return answer === puzzle.answer ? { correct: true, mark: 'hit' } : { correct: false, mark: 'miss' };
    },
  });
})();
