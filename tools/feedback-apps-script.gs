const FEEDBACK_RECIPIENT = 'info@praxisartcenter.com';

function doPost(e) {
  const params = (e && e.parameter) || {};
  if (params['confirm-existence']) return feedbackResponse({ ok: false, error: 'Invalid submission' });

  // Cached forms still send the message field during deployment.
  const message = String(params.feedback || params.message || '').trim().slice(0, 5000);
  if (!message) return feedbackResponse({ ok: false, error: 'Empty message' });

  const name = String(params.name || '').trim().slice(0, 200) || 'Anonymous';
  try {
    MailApp.sendEmail({
      to: FEEDBACK_RECIPIENT,
      subject: 'Praxis Nova feedback',
      body: `Name: ${name}\n\n${message}`,
      name: 'Praxis Nova'
    });
  } catch (error) {
    console.error('Nova feedback email failed:', error.message);
    return feedbackResponse({ ok: false, error: 'Feedback email could not be sent' });
  }

  return feedbackResponse({ ok: true });
}

function feedbackResponse(result) {
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}
