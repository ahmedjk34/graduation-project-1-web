import { fetchDeckBySearchTerm } from "@/services/storageServices";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const searchTerm = searchParams.get("searchTerm");

    if (!searchTerm || searchTerm.trim() === "") {
      return NextResponse.json(
        { error: "Missing searchTerm parameter" },
        { status: 400 }
      );
    }

    const decks = await fetchDeckBySearchTerm(searchTerm);

    return NextResponse.json(decks);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch decks" },
      { status: 500 }
    );
  }
}
