import { NextResponse } from "next/server";
import { normalizeState } from "@/lib/normalize";
import { loadState, saveState } from "@/lib/store";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    const state = await loadState();
    return NextResponse.json(state, { headers: NO_STORE });
  } catch (error) {
    console.error("GET /api/state failed", error);
    return NextResponse.json({ error: "Hisab load nahi hua." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body: unknown = await request.json();
    const state = normalizeState(body);
    const saved = await saveState(state);
    return NextResponse.json(saved, { headers: NO_STORE });
  } catch (error) {
    console.error("PUT /api/state failed", error);
    return NextResponse.json({ error: "Data save nahi hua." }, { status: 400 });
  }
}
