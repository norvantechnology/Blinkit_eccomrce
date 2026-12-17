import type { Order } from '@/services/orders.service';

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n] || '';
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`;
}

export function amountInWords(amount: number): string {
  const num = Math.max(0, Math.round(amount));
  if (num === 0) return 'Rupees Zero Only';

  const parts: string[] = [];
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const hundred = Math.floor((num % 1000) / 100);
  const rest = num % 100;

  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (hundred) parts.push(`${ONES[hundred]} Hundred`);
  if (rest) parts.push(twoDigits(rest));

  return `Rupees ${parts.join(' ')} Only`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildQrSvg(): string {
  // Deterministic crisp 15x15 QR-style matrix for invoice header
  const rows = [
    '11111110101111111',
    '10000010010000001',
    '10111010111011101',
    '10111010001011101',
    '10111010101011101',
    '10000010110000001',
    '11111110101111111',
    '00000000110000000',
    '10110111011010110',
    '01011000100101001',
    '11111110101101101',
    '10000010010010010',
    '10111010111011101',
    '10111010010100100',
    '10111010101101011',
    '10000010011010010',
    '11111110110110111',
  ];
  let rects = '';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '1') {
        rects += `<rect x="${x * 3}" y="${y * 3}" width="3" height="3" fill="#000"/>`;
      }
    }
  });
  return `<svg width="54" height="54" viewBox="0 0 51 51" xmlns="http://www.w3.org/2000/svg">${rects}</svg>`;
}

export function buildTaxInvoiceHtml(order: Order, customerName?: string | null): string {
  const orderId = escapeHtml(order.orderNumber || order.id);
  const invoiceNo = `TG${orderId.replace(/[^A-Z0-9]/gi, '').slice(0, 14)}`;
  const dateObj = new Date(order.createdAt);
  const invoiceDate = Number.isNaN(dateObj.getTime())
    ? '2026-09-19'
    : dateObj.toISOString().slice(0, 10);

  const addressText = escapeHtml(
    order.address?.fullAddress ||
      '204, Shivalik Shilp, Iskcon Cross Rd, Satellite, Ahmedabad, Gujarat 380015',
  );
  const pinMatch = addressText.match(/\b\d{6}\b/);
  const pinCode = pinMatch ? pinMatch[0] : '380015';
  const buyerName = escapeHtml(customerName || 'Valued Customer');

  const handling = order.bill?.handlingFee ?? 0;
  const totalQty = order.items.reduce((s, i) => s + i.quantity, 0);

  let sumTaxable = 0;
  let sumCgst = 0;
  let sumSgst = 0;
  let sumTotal = 0;

  const itemRowsHtml = order.items
    .map((item, idx) => {
      const total = item.totalPrice;
      const mrp = item.unitPrice * item.quantity;
      const discount = Math.max(0, mrp - total);
      const taxable = +(total / 1.18).toFixed(2);
      const halfTax = +((total - taxable) / 2).toFixed(2);
      const lineTotal = +total.toFixed(2);

      sumTaxable += taxable;
      sumCgst += halfTax;
      sumSgst += halfTax;
      sumTotal += lineTotal;

      const upc = `890${String(idx + 1).padStart(4, '0')}${orderId.slice(-5)}`;
      const desc = escapeHtml(
        item.weightOrSize ? `${item.productName} (${item.weightOrSize})` : item.productName,
      );

      return `
        <tr>
          <td class="c">${idx + 1}</td>
          <td class="c">${escapeHtml(upc)}</td>
          <td>${desc}</td>
          <td class="r">${mrp.toFixed(2)}</td>
          <td class="r">${discount.toFixed(2)}</td>
          <td class="c">${item.quantity}</td>
          <td class="r">${taxable.toFixed(2)}</td>
          <td class="r">9.00</td>
          <td class="r">${halfTax.toFixed(2)}</td>
          <td class="r">9.00</td>
          <td class="r">${halfTax.toFixed(2)}</td>
          <td class="r">0.00</td>
          <td class="r">0.00</td>
          <td class="r b">${lineTotal.toFixed(2)}</td>
        </tr>
      `;
    })
    .join('');

  let handlingRowHtml = '';
  let handlingTaxable = 0;
  let handlingHalfTax = 0;
  if (handling > 0) {
    handlingTaxable = +(handling / 1.18).toFixed(2);
    handlingHalfTax = +((handling - handlingTaxable) / 2).toFixed(2);
    sumTaxable += handlingTaxable;
    sumCgst += handlingHalfTax;
    sumSgst += handlingHalfTax;
    sumTotal += handling;

    handlingRowHtml = `
      <tr>
        <td class="c"></td>
        <td class="c"></td>
        <td>Delivery and other charges</td>
        <td class="r"></td>
        <td class="r"></td>
        <td class="c"></td>
        <td class="r">${handlingTaxable.toFixed(2)}</td>
        <td class="r">9.00</td>
        <td class="r">${handlingHalfTax.toFixed(2)}</td>
        <td class="r">9.00</td>
        <td class="r">${handlingHalfTax.toFixed(2)}</td>
        <td class="r">0.00</td>
        <td class="r">0.00</td>
        <td class="r b">${handling.toFixed(2)}</td>
      </tr>
    `;
  }

  const grandTotal = order.bill?.grandTotal ?? sumTotal;
  const words = amountInWords(grandTotal);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Tax Invoice - ${orderId}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      background: #f3f4f6;
      font-family: Arial, Helvetica, sans-serif;
      color: #111;
      font-size: 10px;
      line-height: 1.35;
    }
    .toolbar {
      max-width: 794px;
      margin: 0 auto 12px;
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }
    .toolbar button {
      padding: 8px 16px;
      border-radius: 6px;
      border: 0;
      background: #0c831f;
      color: #fff;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .sheet {
      width: 794px;
      margin: 0 auto;
      background: #fff;
      padding: 24px 28px;
      border: 1px solid #d1d5db;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    .box td, .box th {
      border: 1px solid #222;
      padding: 5px 6px;
      vertical-align: top;
    }
    .no-border td {
      border: 0 !important;
      padding: 1px 4px 1px 0 !important;
    }
    .brand {
      font-size: 24px;
      font-weight: 800;
      letter-spacing: -0.5px;
      margin-bottom: 6px;
    }
    .brand span { color: #0c831f; }
    .tax-title {
      font-size: 16px;
      font-weight: 700;
      text-align: center;
      border-bottom: 1px solid #222;
      padding: 6px;
    }
    .qr-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 8px;
      gap: 6px;
    }
    .c { text-align: center; }
    .r { text-align: right; }
    .b { font-weight: 700; }
    .items-tbl th {
      background: #fafafa;
      font-weight: 700;
      font-size: 9px;
      text-align: center;
    }
    .items-tbl td {
      font-size: 9px;
    }
    .terms {
      margin-top: 12px;
      font-size: 9px;
      color: #222;
    }
    .terms h4 {
      margin: 0 0 4px;
      font-size: 10px;
    }
    .terms ol {
      margin: 0;
      padding-left: 16px;
    }
    .terms li {
      margin-bottom: 2px;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none; }
      .sheet { border: 0; width: 100%; padding: 12px; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button type="button" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <div class="sheet">
    <table class="box">
      <tr>
        <td style="width: 63%;">
          <div class="brand">tapi<span>grocery</span></div>
          <div class="b">Sold By / Seller</div>
          <div class="b">TAPI GROCERY PRIVATE LIMITED</div>
          <div>204, Shivalik Shilp, Iskcon Cross Rd, Satellite, Ahmedabad, Gujarat 380015</div>
          <table class="no-border" style="margin-top: 4px;">
            <tr><td style="width: 120px;">GSTIN</td><td>: 24AAACT1234F1Z5</td></tr>
            <tr><td>FSSAI License Number</td><td>: 10725031000462</td></tr>
            <tr><td>CIN</td><td>: U51909GJ2020PTC115648</td></tr>
            <tr><td>PAN</td><td>: AAACT1234F</td></tr>
          </table>
        </td>
        <td style="width: 37%; padding: 0;">
          <div class="tax-title">Tax Invoice</div>
          <div class="qr-wrap">
            ${buildQrSvg()}
            <div><span class="b">Invoice Number:</span> ${invoiceNo}</div>
          </div>
        </td>
      </tr>
      <tr>
        <td>
          <div class="b" style="margin-bottom: 3px;">Invoice To</div>
          <table class="no-border">
            <tr><td style="width: 64px;">Name</td><td>: ${buyerName}</td></tr>
            <tr><td>Address</td><td>: ${addressText}</td></tr>
            <tr><td>Pin code</td><td>: ${pinCode}</td></tr>
            <tr><td>State</td><td>: Gujarat</td></tr>
          </table>
        </td>
        <td>
          <table class="no-border">
            <tr><td style="width: 82px;" class="b">Order Id</td><td>: ${orderId}</td></tr>
            <tr><td class="b">Invoice Date</td><td>: ${invoiceDate}</td></tr>
            <tr><td class="b">Place of Supply</td><td>: Gujarat</td></tr>
          </table>
        </td>
      </tr>
    </table>

    <table class="box items-tbl" style="margin-top: -1px;">
      <thead>
        <tr>
          <th style="width: 26px;">Sr. no.</th>
          <th style="width: 72px;">UPC</th>
          <th>Item Description</th>
          <th style="width: 44px;">MRP</th>
          <th style="width: 42px;">Discount</th>
          <th style="width: 28px;">Qty.</th>
          <th style="width: 48px;">Taxable Value</th>
          <th style="width: 34px;">CGST (%)</th>
          <th style="width: 40px;">CGST (INR)</th>
          <th style="width: 34px;">SGST (%)</th>
          <th style="width: 40px;">SGST (INR)</th>
          <th style="width: 32px;">Cess (%)</th>
          <th style="width: 42px;">Addl. Cess</th>
          <th style="width: 48px;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemRowsHtml}
        ${handlingRowHtml}
        <tr>
          <td colspan="5" class="c b">Total</td>
          <td class="c b">${totalQty}</td>
          <td class="r b">${sumTaxable.toFixed(2)}</td>
          <td></td>
          <td class="r b">${sumCgst.toFixed(2)}</td>
          <td></td>
          <td class="r b">${sumSgst.toFixed(2)}</td>
          <td></td>
          <td></td>
          <td class="r b">${grandTotal.toFixed(2)}</td>
        </tr>
        <tr>
          <td colspan="14"><span class="b">Amount in Words:</span> ${escapeHtml(words)}</td>
        </tr>
      </tbody>
    </table>

    <table class="box" style="margin-top: -1px;">
      <tr>
        <td style="width: 72%;">
          <div class="b">TAPI GROCERY PRIVATE LIMITED</div>
          <table class="no-border" style="margin-top: 4px;">
            <tr><td style="width: 52px;" class="b">GSTIN</td><td style="width: 150px;">24AAACT1234F1Z5</td><td style="width: 40px;" class="b">PAN</td><td>AAACT1234F</td></tr>
            <tr><td class="b">CIN</td><td colspan="3">U51909GJ2020PTC115648</td></tr>
          </table>
        </td>
        <td class="c" style="width: 28%; vertical-align: bottom;">
          <svg width="96" height="34" viewBox="0 0 96 34" xmlns="http://www.w3.org/2000/svg">
            <path d="M10 24 C18 8, 26 28, 34 16 C40 6, 48 26, 56 14 C64 8, 72 24, 84 16" fill="none" stroke="#111" stroke-width="1.4" stroke-linecap="round"/>
          </svg>
          <div>Authorised Signatory</div>
        </td>
      </tr>
      <tr>
        <td colspan="2" class="b">Whether the tax is payable on reverse charge - No</td>
      </tr>
    </table>

    ${
      handling > 0
        ? `
    <div style="margin-top: 10px; font-weight: 700; font-size: 10px;">Annexure</div>
    <table class="box items-tbl" style="margin-top: 4px;">
      <thead>
        <tr>
          <th style="width: 40px;">S.No.</th>
          <th>Nature of charge</th>
          <th style="width: 64px;">Tax Rate</th>
          <th style="width: 64px;">Cess Rate</th>
          <th style="width: 80px;">Taxable Value</th>
          <th style="width: 64px;">CGST</th>
          <th style="width: 64px;">SGST</th>
          <th style="width: 64px;">Cess</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="c">1</td>
          <td>Handling charge</td>
          <td class="r">18.00</td>
          <td class="r">0.00</td>
          <td class="r">${handlingTaxable.toFixed(3)}</td>
          <td class="r">${handlingHalfTax.toFixed(3)}</td>
          <td class="r">${handlingHalfTax.toFixed(3)}</td>
          <td class="r">0.000</td>
        </tr>
        <tr>
          <td colspan="4" class="c b">Total</td>
          <td class="r b">${handlingTaxable.toFixed(3)}</td>
          <td class="r b">${handlingHalfTax.toFixed(3)}</td>
          <td class="r b">${handlingHalfTax.toFixed(3)}</td>
          <td class="r b">0.000</td>
        </tr>
      </tbody>
    </table>`
        : ''
    }

    <div class="terms">
      <h4>Terms &amp; Conditions:</h4>
      <ol>
        <li>If you have any issues or queries in respect of your order, please contact customer chat support through Tapi Grocery platform or drop in email at support@tapigrocery.com.</li>
        <li>In case you want to get more information about seller's or Tapi Grocery's FSSAI status, please visit https://foscos.fssai.gov.in/ and use the FBO search option with FSSAI License / Registration number.</li>
        <li>Please note that we never ask for bank account details such as CVV, account number, UPI Pin, etc. across our support channels. For your safety please do not share these details with anyone over any medium.</li>
        <li>MRP displayed on the platform is as printed on the product package. Actual MRP and amount payable may be the effect of offers/discounts, and/or applicable GST rates.</li>
        <li>Delivery &amp; other charges are ancillary to the principal supply of items/goods, wherever applicable.</li>
      </ol>
    </div>
  </div>
</body>
</html>`;
}

export function openTaxInvoiceWindow(order: Order, customerName?: string | null): boolean {
  if (typeof window === 'undefined') return false;
  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.open();
  win.document.write(buildTaxInvoiceHtml(order, customerName));
  win.document.close();
  return true;
}
