// Binary warm-up on the For students page. Hidden until this script runs.
const puzzle = document.querySelector('#binary');
if (puzzle) {
  const switches = [...puzzle.querySelectorAll('.bits button')];
  function setBit(button,on) {
    button.setAttribute('aria-pressed',String(on));
    button.querySelector('span').textContent = on ? '1' : '0';
  }
  puzzle.addEventListener('click',event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.classList.contains('reset')) switches.forEach(bit=>setBit(bit,false));
    else setBit(button,button.getAttribute('aria-pressed') !== 'true');
    const values = switches.filter(bit=>bit.getAttribute('aria-pressed')==='true').map(bit=>Number(bit.value));
    const sum = values.reduce((a,b)=>a+b,0);
    puzzle.querySelector('strong').textContent = sum===9 ? '8 + 1 = 9. You got it!' : 'Total '+sum+(sum>9?' · Try a smaller value':' of 9');
  });
  puzzle.hidden=false;
}
