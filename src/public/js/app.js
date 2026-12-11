document.addEventListener('click', (event) => {
  const removeButton = event.target.closest('[data-remove-row]');
  if (removeButton) {
    const row = removeButton.closest('tr');
    if (row) row.remove();
  }

  const addButton = event.target.closest('[data-add-row]');
  if (addButton) {
    const table = document.querySelector(addButton.dataset.addRow);
    const template = document.querySelector(`${addButton.dataset.addRow}-template`);
    const body = table && table.querySelector('tbody');
    if (template && body) body.appendChild(template.content.cloneNode(true));
  }

  const copyButton = event.target.closest('[data-copy]');
  if (copyButton) {
    const target = document.querySelector(copyButton.dataset.copy);
    if (target) {
      target.select();
      if (navigator.clipboard) navigator.clipboard.writeText(target.value).catch(() => {});
      copyButton.textContent = 'Tersalin';
      setTimeout(() => { copyButton.textContent = 'Salin'; }, 1500);
    }
  }

  const payButton = event.target.closest('[data-snap-pay]');
  if (payButton) {
    event.preventDefault();
    const token = payButton.dataset.snapPay;
    const syncUrl = payButton.dataset.snapSync;
    const fallback = payButton.dataset.snapFallback;
    const selesai = () => {
      if (!syncUrl) {
        window.location.reload();
        return;
      }
      fetch(syncUrl, { method: 'POST' })
        .catch(() => {})
        .finally(() => { window.location.reload(); });
    };
    if (window.snap && token) {
      window.snap.pay(token, {
        onSuccess: selesai,
        onPending: selesai,
        onError: selesai
      });
    } else if (fallback) {
      window.location.href = fallback;
    } else {
      window.alert('Halaman pembayaran Midtrans belum siap. Muat ulang lalu coba lagi.');
    }
  }
});

document.addEventListener('change', (event) => {
  const metode = event.target.closest('input[name="metode_bayar"]');
  if (metode) {
    const form = metode.closest('form');
    if (form) {
      form.querySelectorAll('[data-qr-hide]').forEach((element) => {
        element.hidden = metode.value === 'qr';
      });
    }
  }

  const select = event.target.closest('[data-price-select]');
  if (!select) return;
  const option = select.selectedOptions[0];
  if (!option) return;
  const row = select.closest('tr');
  const priceInput = row && row.querySelector(select.dataset.priceSelect);
  if (priceInput && option.dataset.price) priceInput.value = option.dataset.price;
});

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (form.dataset.confirm && !window.confirm(form.dataset.confirm)) {
    event.preventDefault();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('input[name="metode_bayar"][value="qr"]').forEach((radio) => {
    if (!radio.checked) return;
    const form = radio.closest('form');
    if (form) form.querySelectorAll('[data-qr-hide]').forEach((element) => { element.hidden = true; });
  });

  const expired = document.getElementById('qr-expired');
  if (!expired || !expired.dataset.expired) return;
  const teks = expired.dataset.expired;
  const batas = new Date(teks.replace(' ', 'T')).getTime();
  let timer = null;
  function perbarui() {
    const sisa = Math.max(0, Math.floor((batas - Date.now()) / 1000));
    if (sisa === 0) {
      expired.textContent = `${teks} (kedaluwarsa)`;
      if (timer) clearInterval(timer);
      return;
    }
    const menit = String(Math.floor(sisa / 60)).padStart(2, '0');
    const detik = String(sisa % 60).padStart(2, '0');
    expired.textContent = `${teks} (${menit}:${detik})`;
  }
  timer = setInterval(perbarui, 1000);
  perbarui();
});
