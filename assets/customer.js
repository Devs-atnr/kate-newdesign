const selectors = {
  customerAddresses: '[data-customer-addresses]',
  addressCountrySelect: '[data-address-country-select]',
  addressContainer: '[data-address]',
  toggleAddressButton: 'button[aria-expanded]',
  cancelAddressButton: 'button[type="reset"]',
  deleteAddressButton: 'button[data-confirm-message]',
};

const attributes = {
  expanded: 'aria-expanded',
  confirmMessage: 'data-confirm-message',
};

class CustomerAddresses {
  constructor() {
    this.elements = this._getElements();
    if (Object.keys(this.elements).length === 0) return;
    this._setupCountries();
    this._setupEventListeners();
  }

  _getElements() {
    const container = document.querySelector(selectors.customerAddresses);
    return container
      ? {
          container,
          addressContainer: container.querySelector(selectors.addressContainer),
          toggleButtons: container.querySelectorAll(selectors.toggleAddressButton),
          cancelButtons: container.querySelectorAll(selectors.cancelAddressButton),
          deleteButtons: container.querySelectorAll(selectors.deleteAddressButton),
          countrySelects: container.querySelectorAll(selectors.addressCountrySelect),
        }
      : {};
  }

  _setupCountries() {
    if (Shopify && Shopify.CountryProvinceSelector) {
      // For the "new address" form
      new Shopify.CountryProvinceSelector('AddressCountryNew', 'AddressProvinceNew', {
        hideElement: 'AddressProvinceContainerNew',
      });

      // For each edit address form
      this.elements.countrySelects.forEach((select) => {
        const formId = select.dataset.formId;
        new Shopify.CountryProvinceSelector(`AddressCountry_${formId}`, `AddressProvince_${formId}`, {
          hideElement: `AddressProvinceContainer_${formId}`,
        });
      });
    }
  }

  _setupEventListeners() {
    this.elements.toggleButtons.forEach((button) => {
      button.addEventListener('click', this._handleAddEditButtonClick);
    });

    this.elements.cancelButtons.forEach((button) => {
      button.addEventListener('click', this._handleCancelButtonClick);
    });

    this.elements.deleteButtons.forEach((button) => {
      button.addEventListener('click', this._handleDeleteButtonClick);
    });

    // Global modal close logic
    document.addEventListener('click', (e) => {
      if (e.target.matches('[data-close-modal]')) {
        this._closeModal();
      }
    });
  }

  _handleAddEditButtonClick = ({ currentTarget }) => {
    const addressId = currentTarget.dataset.addressId;
    const addressForm = document.getElementById(`EditAddress_${addressId}`);
    const modal = document.getElementById('addressModal');
    const modalBody = document.getElementById('modalAddressFormContainer');

    if (addressForm && modal && modalBody) {
      modalBody.innerHTML = '';
      modalBody.appendChild(addressForm);
      addressForm.classList.remove('hidden');
      modal.classList.remove('hidden');

      // Reinitialize country/province dropdown for the moved form
      const countrySelect = addressForm.querySelector(selectors.addressCountrySelect);
      const formId = countrySelect?.dataset.formId;
      if (Shopify && Shopify.CountryProvinceSelector && formId) {
        new Shopify.CountryProvinceSelector(`AddressCountry_${formId}`, `AddressProvince_${formId}`, {
          hideElement: `AddressProvinceContainer_${formId}`,
        });
      }

      // Attach cancel logic inside modal
      const cancelButton = addressForm.querySelector(selectors.cancelAddressButton);
      if (cancelButton) {
        cancelButton.addEventListener(
          'click',
          (e) => {
            e.preventDefault();
            this._closeModal();
          },
          { once: true }
        );
      }
    }
  };

  _handleCancelButtonClick = ({ currentTarget }) => {
    this._closeModal();
  };

  _handleDeleteButtonClick = ({ currentTarget }) => {
    if (confirm(currentTarget.getAttribute(attributes.confirmMessage))) {
      Shopify.postLink(currentTarget.dataset.target, {
        parameters: { _method: 'delete' },
      });
    }
  };

  _closeModal() {
    const modal = document.getElementById('addressModal');
    const form = document.querySelector('#modalAddressFormContainer .edit-address-form');

    if (modal) modal.classList.add('hidden');
    if (form) {
      form.classList.add('hidden');
      document.body.appendChild(form); // Optional: move back to original container
    }
  }
}

 document.addEventListener('DOMContentLoaded', function () {
    const tabButtons = document.querySelectorAll('.tab-link');
    const breadcrumb = document.querySelector('.mobile-breadcrumb');
    const defaultTitle = 'My Account';

    // Update breadcrumb function
    function updateBreadcrumb(title) {
      breadcrumb.textContent = title ? `${defaultTitle} / ${title}` : defaultTitle;
    }

    // Load from localStorage
    const storedTabTitle = localStorage.getItem('selectedTabTitle');
    updateBreadcrumb(storedTabTitle);

    // Store on click
    tabButtons.forEach(button => {
      button.addEventListener('click', () => {
        const title = button.textContent.trim();
        localStorage.setItem('selectedTabTitle', title);
        updateBreadcrumb(title);
      });
    });
  });

document.querySelectorAll('.summary-card.comm-pref-card').forEach(card => {
  card.addEventListener('click', function () {
    // Loop through all cards
    document.querySelectorAll('.summary-card.comm-pref-card').forEach(c => {
      // Remove active-card from all
      c.classList.remove('active-card');

      // Uncheck all radios
      const radio = c.querySelector('input[type="radio"]');
      if (radio) radio.checked = false;
    });

    // Add active class to clicked card
    this.classList.add('active-card');

    // Check its radio input
    const selectedRadio = this.querySelector('input[type="radio"]');
    if (selectedRadio) selectedRadio.checked = true;
  });
});


document.addEventListener('DOMContentLoaded', function () {
  // Attach click to all buttons with this class
  document.querySelectorAll('.open-preferences-modal').forEach(button => {
    button.addEventListener('click', function (e) {
      const modal = document.getElementById('preferences-details-modal');
      if (modal) {
        modal.classList.add('show');
      }
    });
  });

  // Close buttons inside the preferences modal
  document.querySelectorAll('#preferences-details-modal .close-btn, #preferences-details-modal .close-btnn').forEach(closeBtn => {
    closeBtn.addEventListener('click', function () {
      const modal = document.getElementById('preferences-details-modal');
      if (modal) {
        modal.classList.remove('show');
      }
    });
  });

  // Optional: Close modal on outside click
  document.getElementById('preferences-details-modal')?.addEventListener('click', function (e) {
    if (e.target === this) {
      this.classList.remove('show');
    }
  });
});