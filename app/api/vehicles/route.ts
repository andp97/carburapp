import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { isFuelType, resolveVehicleFuelType } from '@/lib/fuel';
import { FUEL_TYPES } from '@/lib/types';

export const dynamic = 'force-dynamic';

async function getPrisma() {
  const { prisma } = await import('@/lib/prisma');
  return prisma;
}

async function withResolvedFuelType<T extends { id: string; fuelType: string | null }>(
  prisma: Awaited<ReturnType<typeof getPrisma>>,
  vehicle: T,
): Promise<T> {
  if (isFuelType(vehicle.fuelType)) return vehicle;

  const latestFuelExpense = await prisma.expense.findFirst({
    where: {
      vehicleId: vehicle.id,
      expenseType: 'carburante',
      fuelType: { not: null },
    },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    select: { fuelType: true, expenseType: true, date: true, createdAt: true },
  });

  const resolved = resolveVehicleFuelType(vehicle.fuelType, latestFuelExpense ? [latestFuelExpense] : []);
  if (!resolved) return vehicle;

  const updated = await prisma.vehicle.update({
    where: { id: vehicle.id },
    data: { fuelType: resolved },
  });
  return { ...vehicle, ...updated };
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session.user) {
      return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    }

    const prisma = await getPrisma();
    const vehicles = await prisma.vehicle.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'asc' },
    });

    const resolved = await Promise.all(vehicles.map((vehicle) => withResolvedFuelType(prisma, vehicle)));
    return NextResponse.json(resolved);
  } catch (error) {
    console.error('GET /api/vehicles error:', error);
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.user) {
      return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    }

    const body = await req.json();
    const { name, plate, year, fuelType } = body;

    if (!name || !plate || !year) {
      return NextResponse.json({ error: 'name, plate, year are required' }, { status: 400 });
    }

    // Validate name
    if (typeof name !== 'string' || name.trim().length === 0 || name.length > 100) {
      return NextResponse.json({ error: 'name must be a string between 1 and 100 characters' }, { status: 400 });
    }

    // Validate plate
    if (typeof plate !== 'string' || plate.trim().length === 0 || plate.length > 20) {
      return NextResponse.json({ error: 'plate must be a string between 1 and 20 characters' }, { status: 400 });
    }

    // Validate year
    const currentYear = new Date().getFullYear();
    const yearNum = Number(year);
    if (!Number.isInteger(yearNum) || !isFinite(yearNum) || yearNum < 1900 || yearNum > currentYear + 1) {
      return NextResponse.json(
        { error: `year must be an integer between 1900 and ${currentYear + 1}` },
        { status: 400 }
      );
    }

    // fuelType is optional on the API so existing records/clients keep working.
    // The UI always sends a value when creating a vehicle.
    let fuelTypeValue: string | null = null;
    if (fuelType != null && fuelType !== '') {
      if (!isFuelType(fuelType)) {
        return NextResponse.json(
          { error: `fuelType must be one of: ${FUEL_TYPES.join(', ')}` },
          { status: 400 }
        );
      }
      fuelTypeValue = fuelType;
    }

    const prisma = await getPrisma();
    const vehicle = await prisma.vehicle.create({
      data: {
        userId: session.user.id,
        name: String(name).trim(),
        plate: String(plate).toUpperCase().trim(),
        year: yearNum,
        fuelType: fuelTypeValue,
      },
    });

    return NextResponse.json(vehicle, { status: 201 });
  } catch (error) {
    console.error('POST /api/vehicles error:', error);
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }
}
