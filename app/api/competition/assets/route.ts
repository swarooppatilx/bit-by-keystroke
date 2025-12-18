import { NextRequest, NextResponse } from "next/server";

const ASSETS = {
  boot:
    "Press any key to get started. This is your warm-up round. Familiarize yourself with the keyboard and typing speed tracking.",
  code: `function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

function factorial(n) {
  return n === 0 ? 1 : n * factorial(n - 1);
}

function palindrome(str) {
  const clean = str.replace(/[^a-z0-9]/gi, '').toLowerCase();
  return clean === clean.split('').reverse().join('');
}`,
  error: `function sumArray(arr) {
  let total = 0;
  for (let i = 0; i < arr.length; i++) {
    total += arr[i];
  }
  return total;
}

function findMax(arr) {
  let max = arr[0];
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] > max) {
      max = arr[i];
    }
  }
  return max;
}`,
  errorCode: `function sumArray(ar) {
  let total = 0;
  for (let i = 0; i <= arr.length; i++) {
    total += arr[i];
  }
  return totl;
}

function findMax(arr) {
  let max = arr[0];
  for (let i = 1; i < arr.lenght; i++) {
    if (arr[i] > max) {
      max = arr[i]
    }
  }
  return max;
}`,
  memory: [
    "JavaScript",
    "TypeScript",
    "MongoDB",
    "Express",
    "Next.js",
    "React",
    "Tailwind",
    "Keyboard",
  ],
};

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type");

  if (
    !type || !["boot", "code", "error", "errorCode", "memory"].includes(type)
  ) {
    return NextResponse.json({ error: "Invalid asset type" }, { status: 400 });
  }

  return NextResponse.json({
    type,
    asset: ASSETS[type as keyof typeof ASSETS],
  });
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, asset } = body;

    if (
      !type || !["boot", "code", "error", "errorCode", "memory"].includes(type)
    ) {
      return NextResponse.json({ error: "Invalid asset type" }, {
        status: 400,
      });
    }

    // Update the in-memory assets (in production, this should update a database)
    (ASSETS as any)[type] = asset;

    return NextResponse.json({
      success: true,
      type,
      asset: ASSETS[type as keyof typeof ASSETS],
    });
  } catch (error) {
    console.error("Failed to update asset:", error);
    return NextResponse.json({ error: "Failed to update asset" }, {
      status: 500,
    });
  }
}
