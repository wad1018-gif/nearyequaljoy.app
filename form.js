(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const form = $('#ticket-form');
  const STORAGE_KEY = 'ticket-form-data-v1';

  /* ---------- 1. 時間セレクト ---------- */
  function buildTimeOptions(select) {
    const ph = document.createElement('option');
    ph.value = ''; ph.disabled = true; ph.selected = true; ph.textContent = '選択';
    select.appendChild(ph);
    for (let m = 0; m < 24 * 60; m += 5) {
      const hh = String(Math.floor(m / 60)).padStart(2, '0');
      const mm = String(m % 60).padStart(2, '0');
      const opt = document.createElement('option');
      opt.value = `${hh}:${mm}`; opt.textContent = `${hh}:${mm}`;
      select.appendChild(opt);
    }
  }
  buildTimeOptions($('#after-open-input'));
  buildTimeOptions($('#after-start-input'));

  /* ---------- 2. 画像圧縮 ---------- */
  function compressImage(file, maxSize = 1000, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxSize || height > maxSize) {
            const ratio = Math.min(maxSize / width, maxSize / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width; canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => reject(new Error('image load failed'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  /* ---------- 3. 要素参照 ---------- */
  const ticketPhotoFile = $('#ticket-photo-file');
  const ticketPhotoPreview = $('#ticket-photo-preview');
  const ticketPhotoClear = $('#ticket-photo-clear');
  const ticketPhotoData = $('#ticket-photo-data');

  const afterPhotoFile = $('#after-photo-file');
  const afterPhotoPreview = $('#after-photo-preview');
  const afterPhotoClear = $('#after-photo-clear');
  const afterPhotoData = $('#after-photo-data');
  const samePhoto = $('#same-photo');

  function setPreview(img, clearBtn, dataUrl) {
    if (dataUrl) {
      img.src = dataUrl; img.hidden = false;
      if (clearBtn) clearBtn.hidden = false;
    } else {
      img.removeAttribute('src'); img.hidden = true;
      if (clearBtn) clearBtn.hidden = true;
    }
  }

  /* ---------- 4. 写真フィールドのセットアップ ---------- */
  function bindPhotoField(fileInput, preview, clearBtn, dataInput, onChange) {
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;
      try {
        const dataUrl = await compressImage(file);
        dataInput.value = dataUrl;
        setPreview(preview, clearBtn, dataUrl);
        if (onChange) onChange();
      } catch (e) {
        console.error(e);
        showToast('画像の読み込みに失敗しました');
        fileInput.value = '';
      }
    });
    clearBtn.addEventListener('click', () => {
      dataInput.value = '';
      fileInput.value = '';
      setPreview(preview, clearBtn, '');
      if (onChange) onChange();
    });
  }

  bindPhotoField(ticketPhotoFile, ticketPhotoPreview, ticketPhotoClear,
    ticketPhotoData, () => syncPhoto());
  bindPhotoField(afterPhotoFile, afterPhotoPreview, afterPhotoClear,
    afterPhotoData, () => updateAfterPreview());

  /* ---------- 5. 写真の「同じ」連動 ---------- */
  function updateAfterPreview() {
    const same = samePhoto.checked;
    const data = same ? ticketPhotoData.value : afterPhotoData.value;
    afterPhotoPreview.src = data || '';
    afterPhotoPreview.hidden = !data;
    afterPhotoFile.disabled = same;
    afterPhotoClear.hidden = same || !data;
  }

  function syncPhoto() {
    if (samePhoto.checked) afterPhotoData.value = ticketPhotoData.value;
    updateAfterPreview();
  }
  samePhoto.addEventListener('change', syncPhoto);
  syncPhoto();

  /* ---------- 6. 座席・名義の「同じ」連動 ---------- */
  function bindLinked(checkboxId, targetId, sourceId) {
    const cb = $(checkboxId), target = $(targetId), source = $(sourceId);
    const sync = () => {
      if (cb.checked) { target.value = source.value; target.disabled = true; }
      else { target.disabled = false; }
    };
    cb.addEventListener('change', sync);
    source.addEventListener('input', sync);
    source.addEventListener('change', sync);
    sync();
  }
  bindLinked('#same-seat', '#after-seat-input', '#ticket-seat-input');
  bindLinked('#same-holder', '#after-holder-input', '#ticket-holder-name-input');

  /* ---------- 7. 公演日 → 隠しフィールド ---------- */
  const datePicker = $('#after-date-picker');
  const yearInput = $('#after-year-input');
  const dateInput = $('#after-date-input');
  const weekdayInput = $('#after-weekday-input');
  const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

  function updateDateHidden() {
    if (!datePicker.value) {
      yearInput.value = dateInput.value = weekdayInput.value = '';
      return;
    }
    const d = new Date(datePicker.value + 'T00:00:00');
    yearInput.value = d.getFullYear();
    dateInput.value = `${d.getMonth() + 1}/${d.getDate()}`;
    weekdayInput.value = WEEKDAYS[d.getDay()];
  }
  datePicker.addEventListener('change', updateDateHidden);
  updateDateHidden();

  /* ---------- 8. textarea 自動リサイズ ---------- */
  function resizeAllTextareas() {
    form.querySelectorAll('textarea').forEach((el) => {
      el.style.height = 'auto';
      el.style.height = el.scrollHeight + 'px';
    });
  }
  function setupAutoResize() {
    form.querySelectorAll('textarea').forEach((el) => {
      el.addEventListener('input', () => {
        el.style.height = 'auto';
        el.style.height = el.scrollHeight + 'px';
      });
    });
    resizeAllTextareas();
  }

  /* ---------- 9. データ収集 / 復元 ---------- */
  const FIELD_SELECTOR =
    'input[type="text"], input[type="hidden"], input[type="date"], textarea, select';

  function collect() {
    const data = { _checkbox: {} };
    form.querySelectorAll(FIELD_SELECTOR).forEach((el) => {
      if (el.id) data[el.id] = el.value;
    });
    form.querySelectorAll('input[type="checkbox"]').forEach((el) => {
      if (el.id) data._checkbox[el.id] = el.checked;
    });
    return data;
  }

  function restore() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      form.querySelectorAll('input[type="checkbox"]').forEach((el) => {
        if (el.id && data._checkbox && el.id in data._checkbox) {
          el.checked = data._checkbox[el.id];
        }
      });
      form.querySelectorAll(FIELD_SELECTOR).forEach((el) => {
        if (el.id && el.id in data) el.value = data[el.id];
      });
      setPreview(ticketPhotoPreview, ticketPhotoClear, ticketPhotoData.value);
      updateAfterPreview();
      ['#same-seat', '#same-holder'].forEach((id) => {
        const cb = $(id);
        if (cb.checked) cb.dispatchEvent(new Event('change', { bubbles: true }));
      });
      updateDateHidden();
      resizeAllTextareas();
    } catch (e) {
      console.warn('restore failed', e);
    }
  }

  /* ---------- 10. 保存 / 削除 ---------- */
  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(collect()));
    showToast('保存しました');
  }

  function reset() {
    form.reset();
    localStorage.removeItem(STORAGE_KEY);
    ticketPhotoData.value = '';
    afterPhotoData.value = '';
    ticketPhotoFile.value = '';
    afterPhotoFile.value = '';
    setPreview(ticketPhotoPreview, ticketPhotoClear, '');
    $('#same-seat').checked = true;
    $('#same-holder').checked = true;
    samePhoto.checked = true;
    $('#after-seat-input').disabled = true;
    $('#after-holder-input').disabled = true;
    updateDateHidden();
    syncPhoto();
    resizeAllTextareas();
    showToast('削除しました');
  }

  /* ---------- 11. チケットプレビュー ---------- */
  function openTicket() {
    const data = collect();
    const photoURL = data['after-photo-data'] || '';

    const rows = [];
    if (data['after-year-input'] || data['after-date-input']) {
      rows.push(['公演日',
        `${data['after-year-input']}年 ${data['after-date-input']}（${data['after-weekday-input']}）`]);
    }
    if (data['after-open-input'] || data['after-start-input']) {
      rows.push(['OPEN / START', `${data['after-open-input']} / ${data['after-start-input']}`]);
    }
    if (data['after-venue-input']) rows.push(['会場', data['after-venue-input']]);
    if (data['after-seat-input']) {
      const t = data['after-seat-type-input'];
      rows.push(['座席', data['after-seat-input'] + (t ? `（${t}）` : '')]);
    }
    if (data['after-holder-input']) {
      const h = data['after-holder-input'];
      rows.push(['名義', h.includes('\n') ? h : h + ' さま']);
    }

    const rowHTML = rows.map(([k, v]) =>
      `<div class="ticket__row"><dt>${k}</dt><dd>${escapeHTML(v)}</dd></div>`).join('');

    const overlay = document.createElement('div');
    overlay.className = 'ticket-modal-overlay';
    overlay.innerHTML = `
      <div class="ticket-modal" role="dialog" aria-modal="true" aria-label="チケットプレビュー">
        <button class="ticket-modal__close" aria-label="閉じる">×</button>
        <article class="ticket">
          <header class="ticket__header">JOY</header>
          <div class="ticket__body">
            ${rowHTML || '<p style="color:#999;text-align:center;padding:20px 0;">入力内容がありません</p>'}
            ${photoURL ? `<div class="ticket__photo"><img src="${photoURL}" alt=""></div>` : ''}
          </div>
        </article>
        <div class="ticket-modal__actions">
          <button type="button" class="ticket-modal__save-img">画像として保存</button>
          <button type="button" class="ticket-modal__print">印刷 / PDF保存</button>
        </div>
      </div>`;
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.matches('.ticket-modal__close')) overlay.remove();
    });
    overlay.querySelector('.ticket-modal__print')
      .addEventListener('click', () => window.print());
    overlay.querySelector('.ticket-modal__save-img')
      .addEventListener('click', () => saveTicketImage());
    document.body.appendChild(overlay);
  }

  async function saveTicketImage() {
    const ticketEl = document.querySelector('.ticket');
    if (!ticketEl) return;
    try {
      const canvas = await html2canvas(ticketEl, {
        backgroundColor: '#faf8f4',
        scale: 2,
        useCORS: true
      });
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], `ticket-${Date.now()}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: 'チケット' });
            return;
          } catch (err) {
            // キャンセル時はダウンロードにフォールバック
          }
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }, 'image/png');
    } catch (e) {
      console.error(e);
      showToast('画像の保存に失敗しました');
    }
  }

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------- 12. Toast ---------- */
  function showToast(msg) {
    let toast = $('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 1800);
  }

  /* ---------- 13. イベント登録 & 初期化 ---------- */
  form.addEventListener('submit', (e) => { e.preventDefault(); save(); });
  $('#reset-form').addEventListener('click', () => {
    if (confirm('入力内容を削除しますか？')) reset();
  });
  $('#open-ticket').addEventListener('click', openTicket);

  restore();
  setupAutoResize();
})();