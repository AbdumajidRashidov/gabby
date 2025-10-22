// Google Sheets integration
// Follow these steps to set up:
// 1. Create a Google Sheet
// 2. Go to Extensions > Apps Script
// 3. Paste the Apps Script code (see below)
// 4. Deploy as Web App
// 5. Copy the deployment URL and paste it in .env.local as GOOGLE_SHEETS_URL

export async function submitToGoogleSheets(data: any, formType: 'lead' | 'contact') {
  const sheetUrl = process.env.NEXT_PUBLIC_GOOGLE_SHEETS_URL;

  if (!sheetUrl) {
    console.error('Google Sheets URL not configured');
    return false;
  }

  try {
    const payload = {
      formType,
      timestamp: new Date().toISOString(),
      ...data,
    };

    // Send to Google Sheets (fire and forget)
    fetch(sheetUrl, {
      method: 'POST',
      mode: 'no-cors', // Google Apps Script requires this
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }).catch(err => {
      console.error('Error sending to Google Sheets:', err);
    });

    // Return success immediately since no-cors doesn't give us a response
    // The data will be saved in the background
    return true;
  } catch (error) {
    console.error('Error submitting to Google Sheets:', error);
    return false;
  }
}

/*
GOOGLE APPS SCRIPT CODE - Paste this in your Google Sheet's Apps Script editor:

function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet();
    var data = JSON.parse(e.postData.contents);

    // Determine which sheet to use based on form type
    var sheetName = data.formType === 'lead' ? 'Leads' : 'Contact Forms';
    var targetSheet = sheet.getSheetByName(sheetName);

    // Create sheet if it doesn't exist
    if (!targetSheet) {
      targetSheet = sheet.insertSheet(sheetName);

      // Add headers based on form type
      if (data.formType === 'lead') {
        targetSheet.appendRow([
          'Timestamp',
          'Name',
          'Shop Name',
          'Phone',
          'Email',
          'Postcode',
          'Location',
          'Message'
        ]);
      } else {
        targetSheet.appendRow([
          'Timestamp',
          'Name',
          'Email',
          'Phone',
          'Subject',
          'Message'
        ]);
      }
    }

    // Add the data
    if (data.formType === 'lead') {
      targetSheet.appendRow([
        data.timestamp,
        data.name,
        data.shopName,
        data.phone,
        data.email,
        data.postcode,
        data.location,
        data.message || ''
      ]);
    } else {
      targetSheet.appendRow([
        data.timestamp,
        data.name,
        data.email,
        data.phone || '',
        data.subject,
        data.message
      ]);
    }

    // Send email notification (optional)
    var emailAddress = 'your-email@example.com'; // Change this to your email
    var subject = 'New ' + (data.formType === 'lead' ? 'Lead' : 'Contact') + ' Form Submission';
    var message = 'New form submission:\n\n' + JSON.stringify(data, null, 2);
    MailApp.sendEmail(emailAddress, subject, message);

    return ContentService
      .createTextOutput(JSON.stringify({ result: 'success' }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ result: 'error', error: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService.createTextOutput('Google Sheets integration is working!');
}

SETUP INSTRUCTIONS:
1. Open your Google Sheet
2. Go to Extensions > Apps Script
3. Delete any existing code and paste the above script
4. Save the project (give it a name like "Form Handler")
5. Click Deploy > New deployment
6. Select "Web app" as the deployment type
7. Set "Execute as" to "Me"
8. Set "Who has access" to "Anyone"
9. Click "Deploy"
10. Copy the Web App URL
11. Create a .env.local file in your project root and add:
    NEXT_PUBLIC_GOOGLE_SHEETS_URL=your-web-app-url-here
12. Update the email address in the Apps Script to receive notifications
*/
