import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/adminAuth";
import connectToDB from "@/lib/mongoose";
import GameConfig from "@/models/Admin";

type AssetType = "boot" | "code" | "error" | "errorCode" | "memory";

function isAssetType(value: unknown): value is AssetType {
  return (
    typeof value === "string" &&
    ["boot", "code", "error", "errorCode", "memory"].includes(value)
  );
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === "string")
  );
}

export async function GET(req: NextRequest) {
  try {
    await connectToDB();

    const type = req.nextUrl.searchParams.get("type");

    if (
      !type || !["boot", "code", "error", "errorCode", "memory"].includes(type)
    ) {
      return NextResponse.json({ error: "Invalid asset type" }, {
        status: 400,
      });
    }

    const config = await GameConfig.findOne();

    if (!config || !config.assets) {
      return NextResponse.json({ error: "Assets not found" }, {
        status: 404,
      });
    }

    let asset = config.assets[type as keyof typeof config.assets];

    // Boot round: allow multiple paragraphs in a single string and return
    // a random paragraph to support "Try Another Paragraph".
    if (type === "boot" && typeof asset === "string") {
      const paragraphs = asset
        .split(/\n\s*\n+/)
        .map((p) => p.trim())
        .filter(Boolean);
      if (paragraphs.length > 1) {
        asset = paragraphs[Math.floor(Math.random() * paragraphs.length)];
      }
    }

    return NextResponse.json({
      type,
      asset,
    });
  } catch (error) {
    console.error("Failed to fetch asset:", error);
    return NextResponse.json({ error: "Failed to fetch asset" }, {
      status: 500,
    });
  }
}

export async function PUT(req: NextRequest) {
  try {
    if (!isAdminAuthorized(req.headers)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDB();

    const body = await req.json();
    const type = body?.type;
    const asset = body?.asset;

    if (!isAssetType(type)) {
      return NextResponse.json({ error: "Invalid asset type" }, {
        status: 400,
      });
    }

    if (type === "memory") {
      if (!isStringArray(asset)) {
        return NextResponse.json(
          { error: "Invalid asset format" },
          { status: 400 },
        );
      }
    } else {
      if (typeof asset !== "string") {
        return NextResponse.json(
          { error: "Invalid asset format" },
          { status: 400 },
        );
      }
    }

    const config = await GameConfig.findOne();

    if (!config) {
      return NextResponse.json({ error: "Config not found" }, {
        status: 404,
      });
    }

    // Update the asset in the database
    config.assets[type] = asset;
    await config.save();

    return NextResponse.json({
      success: true,
      type,
      asset: config.assets[type],
    });
  } catch (error) {
    console.error("Failed to update asset:", error);
    return NextResponse.json({ error: "Failed to update asset" }, {
      status: 500,
    });
  }
}
