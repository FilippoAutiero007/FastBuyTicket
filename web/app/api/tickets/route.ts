import { NextResponse } from "next/server";
import { SINGLE_LICENSE_PRODUCT } from "@/lib/tickets";

export async function GET() {
  return NextResponse.json({
    success: true,
    data: {
      product: SINGLE_LICENSE_PRODUCT,
    },
  });
}
