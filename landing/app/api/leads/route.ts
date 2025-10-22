import { NextRequest, NextResponse } from 'next/server';
import { submitToGoogleSheets } from '@/lib/googleSheets';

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

    // Log for debugging
    console.log('New lead:', body);

    // Save to Google Sheets
    const sheetSuccess = await submitToGoogleSheets(body, 'lead');

    if (!sheetSuccess) {
      console.error('Failed to save to Google Sheets');
      // Continue anyway - we don't want to block the user
    }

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
