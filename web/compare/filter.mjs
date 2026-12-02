const rows = Array.from(document.querySelectorAll('[data-state]'));
const state = document.querySelector('#state');
const probe = document.querySelector('#probe');
document.querySelector('#filters').hidden = false;
function filter() {
  let visible = 0;
  for (const row of rows) {
    row.hidden = Boolean(state.value && state.value !== row.dataset.state) || !row.cells[0].textContent.includes(probe.value.trim());
    if (!row.hidden) visible++;
  }
  document.querySelector('#visible').textContent = `${visible} probe comparisons shown across the displayed date pairs`;
}
probe.addEventListener('input',filter);
state.addEventListener('change',filter);
filter();
