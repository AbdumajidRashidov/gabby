import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate required fields
    const { name, shopName, phone, email, postcode, location } = body;
    if (!name || !shopName || !phone || !email || !postcode || !location) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // TODO: Send to your actual backend API or database
    // For now, we'll just log it (replace with your backend endpoint)
    console.log('New lead:', body);

    // TODO: Send to email service (SendGrid, Resend, etc.)
    // await sendEmail({
    //   to: 'leads@trygabby.ai',
    //   subject: `New Lead: ${shopName}`,
    //   body: JSON.stringify(body, null, 2),
    // });

    // TODO: Save to database (MongoDB, PostgreSQL, etc.)
    // await db.leads.create(body);

    // TODO: Add to CRM (HubSpot, Pipedrive, etc.)
    // await crm.addLead(body);

    // TODO: Send to Slack/Discord notification
    // await sendSlackNotification({
    //   text: `🎉 New lead from ${location}: ${shopName}`,
    //   data: body,
    // });

    return NextResponse.json(
      { success: true, message: 'Lead submitted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error processing lead:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
