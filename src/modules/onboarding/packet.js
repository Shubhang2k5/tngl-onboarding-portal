(function (global) {
  'use strict';

  function downloadJoiningPacket() {
    const joinee = global.getActiveJoinee();
    if (!joinee) {
      global.showToast('Candidate profile was not found.');
      return;
    }

    const documents = SITE_DATA.joiningDayDocuments;
    const escape = global.escapeHtml;
    const documentList = documents.map(document =>
      `<li>${escape(document)}</li>`
    ).join('');
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>TNGL Joining Packet · ${escape(joinee.name)}</title>
  <style>
    body{max-width:760px;margin:40px auto;padding:0 24px;color:#172033;font:16px/1.6 Arial,sans-serif}
    h1{margin-bottom:4px;font-size:26px}p{margin:4px 0;color:#526078}
    li{padding:9px 0;border-bottom:1px solid #dce3ec}
    button{margin:20px 0;padding:10px 16px;border:0;border-radius:6px;background:#0055a4;color:#fff;font-size:14px}
    @media print{body{margin:0 auto}button{display:none}}
  </style>
</head>
<body>
  <button type="button" onclick="window.print()">Print / Save as PDF</button>
  <h1>Documents to Carry on Joining Day</h1>
  <p>${escape(joinee.name)} · ${escape(joinee.empId)}</p>
  <p>Role: ${escape(getCandidateRoleLabel(joinee))} · Joining date: ${escape(joinee.doj)}</p>
  <ol>${documentList}</ol>
  <p>JSW Energy · Vijayanagar (TNGL)</p>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeId = String(joinee.empId || 'candidate').replace(/[^A-Za-z0-9_-]/g, '_');
    link.href = url;
    link.download = `TNGL_Joining_Packet_${safeId}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    global.showToast('Offline joining packet downloaded');
  }

  global.downloadJoiningPacket = downloadJoiningPacket;
})(window);
