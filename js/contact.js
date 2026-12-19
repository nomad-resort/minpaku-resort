(() => {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const button = form.querySelector('[type="submit"]');
  const status = form.querySelector('[role="status"]');
  const propertyLocation = form.elements.property_location;
  const service = form.elements.service_type;
  const guidance = document.getElementById('service-guidance');

  document.querySelectorAll('[data-inquiry]').forEach(link => {
    link.addEventListener('click', () => {
      form.elements.inquiry_type.value = link.dataset.inquiry;
    });
  });

  document.querySelectorAll('[data-location]').forEach(link => {
    link.addEventListener('click', () => {
      if (!propertyLocation.value.trim() || propertyLocation.value === propertyLocation.dataset.suggestion) {
        propertyLocation.value = link.dataset.location;
        propertyLocation.dataset.suggestion = propertyLocation.value;
        propertyLocation.setCustomValidity('');
      }
    });
  });

  function updateGuidance() {
    guidance.hidden = service.value !== '清掃・駆けつけのみ';
  }
  service.addEventListener('change', updateGuidance);
  updateGuidance();

  propertyLocation.addEventListener('input', () => propertyLocation.setCustomValidity(''));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    propertyLocation.value = propertyLocation.value.trim();
    if (!propertyLocation.value) {
      propertyLocation.setCustomValidity('市区町村、または「未定」とご記入ください。');
      propertyLocation.reportValidity();
      return;
    }

    const data = new FormData(form);
    button.disabled = true;
    status.textContent = '送信中です。';
    try {
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(data).toString()
      });
      if (!response.ok) throw new Error('Submission failed');
    } catch {
      status.textContent = '送信できませんでした。通信環境をご確認のうえ、再度送信するか、LINEからご相談ください。';
      button.disabled = false;
      return;
    }

    status.textContent = '送信しました。';
    form.dispatchEvent(new CustomEvent('contact:success', {
      bubbles: true,
      detail: { inquiryType: data.get('inquiry_type'), serviceType: data.get('service_type') }
    }));
    window.location.assign('/thanks.html');
  });
})();
