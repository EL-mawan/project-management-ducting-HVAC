import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requirePermission, handleAuthError } from '@/lib/auth-helpers'
import { Permission } from '@/lib/permissions'

// GET /api/ducting/[id] - Get a single ducting record
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.DUCTING_VIEW)
    
    const ducting = await db.ducting.findUnique({
      where: { id: params.id },
      include: {
        project: {
          select: {
            id: true,
            name: true,
          }
        },
        weldingRecords: true,
        inspections: true,
      }
    })

    if (!ducting) {
      return NextResponse.json(
        { error: 'Ducting record not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(ducting)
  } catch (error) {
    return handleAuthError(error)
  }
}

// PUT /api/ducting/[id] - Update a ducting record (requires DUCTING_EDIT permission)
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.DUCTING_EDIT)
    
    const body = await request.json()
    const {
      tagNumber,
      width,
      height,
      length,
      area,
      materialType,
      insulationType,
      fabricationDate,
      installationDate,
      status,
      notes
    } = body

    const ducting = await db.ducting.update({
      where: { id: params.id },
      data: {
        ...(tagNumber && { tagNumber }),
        ...(width !== undefined && { width: parseFloat(width) }),
        ...(height !== undefined && { height: parseFloat(height) }),
        ...(length !== undefined && { length: parseFloat(length) }),
        ...(area && { area }),
        ...(materialType && { materialType }),
        ...(insulationType !== undefined && { insulationType }),
        ...(fabricationDate !== undefined && { fabricationDate: fabricationDate ? new Date(fabricationDate) : null }),
        ...(installationDate !== undefined && { installationDate: installationDate ? new Date(installationDate) : null }),
        ...(status && { status }),
        ...(notes !== undefined && { notes }),
      }
    })

    return NextResponse.json(ducting)
  } catch (error) {
    return handleAuthError(error)
  }
}

// DELETE /api/ducting/[id] - Delete a ducting record (requires DUCTING_DELETE permission)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.DUCTING_DELETE)
    
    await db.ducting.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: 'Ducting record deleted successfully' })
  } catch (error) {
    return handleAuthError(error)
  }
}
