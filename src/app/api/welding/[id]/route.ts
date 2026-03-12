import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requirePermission, handleAuthError } from '@/lib/auth-helpers'
import { Permission } from '@/lib/permissions'

// GET /api/welding/[id] - Get a single welding record
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.WELDING_VIEW)
    
    const weldingRecord = await db.weldingRecord.findUnique({
      where: { id: params.id },
      include: {
        project: {
          select: {
            id: true,
            name: true,
          }
        },
        ducting: {
          select: {
            id: true,
            tagNumber: true,
            width: true,
            height: true,
            length: true,
            area: true,
          }
        }
      }
    })

    if (!weldingRecord) {
      return NextResponse.json(
        { error: 'Welding record not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(weldingRecord)
  } catch (error) {
    return handleAuthError(error)
  }
}

// PUT /api/welding/[id] - Update a welding record (requires WELDING_EDIT permission)
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.WELDING_EDIT)
    
    const body = await request.json()
    const {
      numberOfJoints,
      weldingType,
      welderName,
      welderId,
      inspectionStatus,
      weldingMapPath,
      inspectionDate,
      inspectorName,
      notes
    } = body

    const weldingRecord = await db.weldingRecord.update({
      where: { id: params.id },
      data: {
        ...(numberOfJoints !== undefined && { numberOfJoints: parseInt(numberOfJoints) }),
        ...(weldingType && { weldingType }),
        ...(welderName && { welderName }),
        ...(welderId !== undefined && { welderId }),
        ...(inspectionStatus && { inspectionStatus }),
        ...(weldingMapPath !== undefined && { weldingMapPath }),
        ...(inspectionDate !== undefined && { inspectionDate: inspectionDate ? new Date(inspectionDate) : null }),
        ...(inspectorName !== undefined && { inspectorName }),
        ...(notes !== undefined && { notes }),
      }
    })

    return NextResponse.json(weldingRecord)
  } catch (error) {
    return handleAuthError(error)
  }
}

// DELETE /api/welding/[id] - Delete a welding record (requires WELDING_DELETE permission)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.WELDING_DELETE)
    
    await db.weldingRecord.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: 'Welding record deleted successfully' })
  } catch (error) {
    return handleAuthError(error)
  }
}
