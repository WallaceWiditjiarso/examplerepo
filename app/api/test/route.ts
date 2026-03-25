import { NextRequest, NextResponse } from "next/server";
import { getReapitConfig, testReapitConnection } from "@/lib/reapit";

export async function GET(request: NextRequest) {
  const checkReapit = request.nextUrl.searchParams.get("checkReapit") === "true";
  const config = getReapitConfig();

  const basePayload = {
    success: true,
    environment: {
      hasReapitClientId: Boolean(config.clientId),
      hasReapitClientSecret: Boolean(config.clientSecret),
      hasReapitCustomerId: Boolean(config.customerId),
      apiVersion: config.apiVersion,
      entityType: config.entityType,
    },
  };

  if (!checkReapit) {
    return NextResponse.json(basePayload);
  }

  try {
    const connectionResult = await testReapitConnection();
    return NextResponse.json({
      ...basePayload,
      connection: connectionResult,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Reapit connection test failed.";
    return NextResponse.json(
      {
        ...basePayload,
        success: false,
        message,
      },
      { status: 500 },
    );
  }
}
