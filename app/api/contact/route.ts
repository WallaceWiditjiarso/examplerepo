import { NextResponse } from "next/server";
import {
  submitEnquiryToReapit,
  validateContactPayload,
  type ContactFormPayload,
} from "@/lib/reapit";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<ContactFormPayload>;
    const validation = validateContactPayload(body);

    if (!validation.isValid) {
      return NextResponse.json(
        {
          success: false,
          message: "Please fix the validation errors and try again.",
          errors: validation.errors,
        },
        { status: 400 },
      );
    }

    const result = await submitEnquiryToReapit({
      name: body.name!.trim(),
      email: body.email!.trim(),
      phone: body.phone!.trim(),
      propertyInterest: body.propertyInterest!.trim(),
      investorType: body.investorType!.trim(),
      message: body.message?.trim() || "",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Enquiry submitted to Reapit successfully.",
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Contact form Reapit integration error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Something went wrong while submitting the form.";

    return NextResponse.json(
      {
        success: false,
        message,
      },
      { status: 500 },
    );
  }
}
