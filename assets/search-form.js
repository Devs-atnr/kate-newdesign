class SearchForm extends HTMLElement {
  constructor() {
    super();
    this.input = this.querySelector('input[type="search"]');
    this.resetButton = this.querySelector('button[type="reset"]');

    if (this.input && this.resetButton) {
      this.input.form.addEventListener('reset', this.onFormReset.bind(this));
      this.input.addEventListener(
        'input',
        debounce((event) => {
          this.onChange(event);
        }, 300).bind(this)
      );
    }
  }

  toggleResetButton() {
    if (!this.resetButton) return;
    const shouldShow = this.input.value.length > 0;
    this.resetButton.classList.toggle('hidden', !shouldShow);
  }

  onChange() {
    this.toggleResetButton();
  }

  shouldResetForm() {
    // Prevent reset if predictive search has a selected suggestion
    return !document.querySelector('[aria-selected="true"] a');
  }

  onFormReset(event) {
    event.preventDefault(); // Prevent form reset from restoring previous value
    if (this.shouldResetForm()) {
      this.input.value = ''; // Clear the input
      this.input.focus(); // Refocus input
      this.toggleResetButton(); // Hide reset button if empty
    }
  }
}

customElements.define('search-form', SearchForm);