/**
 * ============================================================================
 * GOOGLE APPS SCRIPT FOR ALOK HEGDE PORTFOLIO
 * 1. Appends every new enquiry into your Google Sheet in real-time
 * 2. Sends an instant notification email to you (alokhegde2@gmail.com)
 * 3. Sends a professional auto-acknowledgement email back to the client
 * ============================================================================
 *
 * HOW TO DEPLOY (2 MINUTES):
 * 1. Create a new Google Sheet at https://sheets.new (e.g. named "Portfolio Inquiries")
 * 2. In Google Sheets, click: Extensions -> Apps Script
 * 3. Delete any default code in Code.gs, paste this entire file, and click Save (disk icon)
 * 4. At the top, verify your recipient email in NOTIFICATION_EMAIL below.
 * 5. Click "Deploy" (top right) -> "New deployment"
 * 6. Click the gear icon (Select type) -> Select "Web app"
 * 7. Set:
 *    - Description: "Portfolio Contact Form API"
 *    - Execute as: "Me" (your Google account)
 *    - Who has access: "Anyone" (IMPORTANT! Allows your website to send data)
 * 8. Click "Deploy" -> Click "Authorize access" -> Choose your Google account
 *    (If you see "Google hasn't verified this app", click "Advanced" -> "Go to Portfolio Contact Form API (unsafe)")
 * 9. Copy the generated "Web app URL" (ends in /exec)
 * 10. Paste that URL into js/main.js in the GOOGLE_SCRIPT_URL variable.
 * ============================================================================
 */

// Your notification email where you want to receive project enquiries:
var NOTIFICATION_EMAIL = "alokhegde2@gmail.com";

function doPost(e) {
  var lock = LockService.getScriptLock();
  // Wait up to 15 seconds for any preceding execution to finish
  lock.tryLock(15000);

  try {
    var doc = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = doc.getSheetByName("Leads") || doc.getActiveSheet();

    // Auto-create headers if sheet is empty
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Timestamp",
        "Client Name",
        "Email Address",
        "Project Requirement",
        "Message / Project Overview",
        "Status"
      ]);
      // Format header row with bold & subtle background
      sheet.getRange(1, 1, 1, 6).setFontWeight("bold").setBackground("#f1f5f9");
      sheet.setFrozenRows(1);
    }

    // Extract parameters
    var data = {};
    if (e.parameter) {
      data = e.parameter;
    }
    // Also parse JSON if received in postData
    if (e.postData && e.postData.contents) {
      try {
        var parsed = JSON.parse(e.postData.contents);
        for (var k in parsed) {
          data[k] = parsed[k];
        }
      } catch (jsonErr) {}
    }

    var timestamp = new Date();
    var name = (data.name || "Anonymous Client").toString().trim();
    var email = (data.email || "No email provided").toString().trim();
    var projectType = (data.projectType || data["project-type"] || "Custom Software Development").toString().trim();
    var message = (data.message || "No project overview provided").toString().trim();

    // 1. APPEND ROW TO GOOGLE SHEET
    sheet.appendRow([
      timestamp,
      name,
      email,
      projectType,
      message,
      "New Lead"
    ]);

    var formattedDate = Utilities.formatDate(timestamp, "Asia/Kolkata", "dd MMM yyyy, hh:mm a (IST)");

    // 2. SEND INSTANT EMAIL NOTIFICATION TO ALOK HEGDE
    var subjectToOwner = "🚀 New Client Enquiry: " + name + " (" + projectType + ")";
    var htmlBodyToOwner = 
      "<div style='font-family: -apple-system, BlinkMacSystemFont, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;'>" +
        "<div style='border-bottom: 2px solid #ff6563; padding-bottom: 12px; margin-bottom: 20px;'>" +
          "<h2 style='color: #0f172a; margin: 0; font-size: 20px;'>New Project Inquiry Received</h2>" +
          "<p style='color: #64748b; font-size: 13px; margin: 4px 0 0;'>Logged into Google Sheets at " + formattedDate + "</p>" +
        "</div>" +
        "<table style='width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 20px;'>" +
          "<tr><td style='padding: 8px 0; color: #64748b; width: 140px;'><strong>Client Name:</strong></td><td style='padding: 8px 0; color: #0f172a; font-weight: 600;'>" + name + "</td></tr>" +
          "<tr><td style='padding: 8px 0; color: #64748b;'><strong>Email Address:</strong></td><td style='padding: 8px 0; color: #ff6563;'><a href='mailto:" + email + "' style='color: #ff6563; text-decoration: none; font-weight: 600;'>" + email + "</a></td></tr>" +
          "<tr><td style='padding: 8px 0; color: #64748b;'><strong>Project Type:</strong></td><td style='padding: 8px 0; color: #0f172a;'>" + projectType + "</td></tr>" +
        "</table>" +
        "<div style='background-color: #f8fafc; border-left: 4px solid #ff6563; padding: 16px; border-radius: 6px; margin-bottom: 20px;'>" +
          "<strong style='color: #0f172a; display: block; margin-bottom: 8px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;'>Project Overview / Requirements:</strong>" +
          "<p style='color: #334155; margin: 0; line-height: 1.6; white-space: pre-wrap; font-size: 14px;'>" + message + "</p>" +
        "</div>" +
        "<div style='border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 12px; color: #94a3b8; text-align: center;'>" +
          "Hit <strong>Reply</strong> to email " + name + " directly.<br>Alok Hegde Software Portfolio • Mangalore, Karnataka, India" +
        "</div>" +
      "</div>";

    var plainBodyToOwner = 
      "New Project Enquiry Received!\n\n" +
      "Client Name: " + name + "\n" +
      "Email: " + email + "\n" +
      "Project Type: " + projectType + "\n" +
      "Received At: " + formattedDate + "\n\n" +
      "Project Overview:\n" + message + "\n\n" +
      "This record has been automatically logged into your Google Sheet.\n" +
      "Reply directly to this email to reach the client.";

    MailApp.sendEmail({
      to: NOTIFICATION_EMAIL,
      replyTo: (email.indexOf("@") > -1) ? email : NOTIFICATION_EMAIL,
      subject: subjectToOwner,
      htmlBody: htmlBodyToOwner,
      body: plainBodyToOwner
    });

    // 3. SEND COURTESY AUTO-ACKNOWLEDGEMENT TO THE CLIENT
    if (email && email.indexOf("@") > -1) {
      try {
        var subjectToClient = "Thank you for contacting Alok Hegde | Project Enquiry Received";
        var htmlBodyToClient = 
          "<div style='font-family: -apple-system, BlinkMacSystemFont, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;'>" +
            "<h2 style='color: #0f172a; margin-top: 0;'>Hello " + name + ",</h2>" +
            "<p style='color: #334155; font-size: 14px; line-height: 1.6;'>Thank you for reaching out regarding your project: <strong>" + projectType + "</strong>.</p>" +
            "<p style='color: #334155; font-size: 14px; line-height: 1.6;'>I have received your project details and will review your technical requirements. I typically review all inquiries and respond within 24 business hours with architectural feedback, timeline, and an initial consultation quote.</p>" +
            "<div style='background-color: #fff7ed; border-left: 4px solid #ff6563; padding: 14px; border-radius: 6px; margin: 20px 0;'>" +
              "<p style='color: #9a3412; font-size: 13px; margin: 0;'><strong>Direct Contact:</strong> If your project is urgent, you can also reach me directly at <a href='mailto:alokhegde2@gmail.com' style='color: #ff6563; font-weight: bold;'>alokhegde2@gmail.com</a>.</p>" +
            "</div>" +
            "<p style='color: #475569; font-size: 14px; margin-bottom: 0;'>Best regards,<br><strong>Alok Hegde</strong><br>Senior Software Engineer<br>Mangalore, Karnataka, India<br><a href='https://alok-hegde.web.app/' style='color: #ff6563;'>alokhegde.dev</a></p>" +
          "</div>";

        MailApp.sendEmail({
          to: email,
          replyTo: NOTIFICATION_EMAIL,
          subject: subjectToClient,
          htmlBody: htmlBodyToClient,
          body: "Hello " + name + ",\n\nThank you for reaching out regarding your project: " + projectType + ".\n\nI have received your project details and will respond within 24 hours.\n\nBest regards,\nAlok Hegde\nalokhegde2@gmail.com\nMangalore, Karnataka, India"
        });
      } catch (clientMailErr) {
        // Continue even if client confirmation email fails (e.g. invalid client email address)
      }
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        status: "success",
        message: "Enquiry successfully logged in Google Sheets and email transmitted."
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        status: "error",
        message: error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  return ContentService
    .createTextOutput("Alok Hegde Portfolio Contact Form API is active and running.")
    .setMimeType(ContentService.MimeType.TEXT);
}
