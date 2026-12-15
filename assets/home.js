const used = document.querySelector('#used');
function calculate() {
  document.querySelector('#amount').textContent = used.value;
  document.querySelector('output').textContent = 'Battery left: ' + (80 - used.valueAsNumber);
}
used.oninput = calculate;
calculate();
used.parentElement.hidden = false;
