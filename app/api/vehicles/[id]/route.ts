import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { isFuelType } from '@/lib/fuel';
import { FUEL_TYPES } from '@/lib/types';

export const dynamic = 'force-dynamic';

async function getPrisma() {
  const { prisma } = await import('@/lib/prisma');
  return prisma;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

    const { id } = await params;
    const prisma = await getPrisma();

    const vehicle = await prisma.vehicle.findFirst({
      where: { id, userId: session.user.id },
    });
    if (!vehicle) return NextResponse.json({ error: 'Veicolo non trovato' }, { status: 404 });

    const body = await req.json();
    const { name, plate, year, fuelType } = body;
    const data: { name?: string; plate?: string; year?: number; fuelType?: string } = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0 || name.length > 100) {
        return NextResponse.json({ error: 'name must be a string between 1 and 100 characters' }, { status: 400 });
      }
      data.name = name.trim();
    }

    if (plate !== undefined) {
      if (typeof plate !== 'string' || plate.trim().length === 0 || plate.length > 20) {
        return NextResponse.json({ error: 'plate must be a string between 1 and 20 characters' }, { status: 400 });
      }
      data.plate = plate.toUpperCase().trim();
    }

    if (year !== undefined) {
      const currentYear = new Date().getFullYear();
      const yearNum = Number(year);
      if (!Number.isInteger(yearNum) || !isFinite(yearNum) || yearNum < 1900 || yearNum > currentYear + 1) {
        return NextResponse.json(
          { error: `year must be an integer between 1900 and ${currentYear + 1}` },
          { status: 400 }
        );
      }
      data.year = yearNum;
    }

    if (fuelType !== undefined) {
      if (!isFuelType(fuelType)) {
        return NextResponse.json(
          { error: `fuelType must be one of: ${FUEL_TYPES.join(', ')}` },
          { status: 400 }
        );
      }
      data.fuelType = fuelType;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'Nessuna modifica richiesta' }, { status: 400 });
    }

    const updated = await prisma.vehicle.update({
      where: { id },
      data,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PATCH /api/vehicles/[id] error:', error);
    return NextResponse.json({ error: 'Errore del server' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

    const { id } = await params;
    const prisma = await getPrisma();

    const vehicle = await prisma.vehicle.findFirst({
      where: { id, userId: session.user.id },
    });
    if (!vehicle) return NextResponse.json({ error: 'Veicolo non trovato' }, { status: 404 });

    await prisma.vehicle.delete({ where: { id } });
    return NextResponse.json({ data: { ok: true } });
  } catch (error) {
    console.error('DELETE /api/vehicles/[id] error:', error);
    return NextResponse.json({ error: 'Errore del server' }, { status: 500 });
  }
}
