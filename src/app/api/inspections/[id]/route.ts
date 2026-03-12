import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requirePermission, requireAnyPermission, handleAuthError } from '@/lib/auth-helpers'
import { Permission } from '@/lib/permissions'

// GET /api/inspections/[id] - Get a single inspection
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.INSPECTION_VIEW)
    
    const inspection = await db.inspection.findUnique({
      where: { id: params.id },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            clientName: true,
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
            materialType: true,
          }
        },
        inspector: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      }
    })

    if (!inspection) {
      return NextResponse.json(
        { error: 'Inspection not found' },
        { status: 404 }
      )
    }

    // Parse JSON fields
    const parsedInspection = {
      ...inspection,
      checklistItems: inspection.checklistItems ? JSON.parse(inspection.checklistItems) : null,
      photoPaths: inspection.photoPaths ? JSON.parse(inspection.photoPaths) : null,
    }

    return NextResponse.json(parsedInspection)
  } catch (error) {
    return handleAuthError(error)
  }
}

// PUT /api/inspections/[id] - Update an inspection (requires INSPECTION_EDIT or INSPECTION_PERFORM permission)
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Both editors and inspectors (who perform inspections) can update
    await requireAnyPermission([Permission.INSPECTION_EDIT, Permission.INSPECTION_PERFORM])
    
    const body = await request.json()
    const {
      inspectionType,
      inspectionDate,
      result,
      inspectorName,
      checklistItems,
      remarks,
      photoPaths,
      temperature,
      pressure,
      leakageRate
    } = body

    const inspection = await db.inspection.update({
      where: { id: params.id },
      data: {
        ...(inspectionType && { inspectionType }),
        ...(inspectionDate && { inspectionDate: new Date(inspectionDate) }),
        ...(result && { result }),
        ...(inspectorName && { inspectorName }),
        ...(checklistItems !== undefined && { checklistItems: JSON.stringify(checklistItems) }),
        ...(remarks !== undefined && { remarks }),
        ...(photoPaths !== undefined && { photoPaths: JSON.stringify(photoPaths) }),
        ...(temperature !== undefined && { temperature: temperature ? parseFloat(temperature) : null }),
        ...(pressure !== undefined && { pressure: pressure ? parseFloat(pressure) : null }),
        ...(leakageRate !== undefined && { leakageRate: leakageRate ? parseFloat(leakageRate) : null }),
      }
    })

    // Parse JSON fields for response
    const parsedInspection = {
      ...inspection,
      checklistItems: inspection.checklistItems ? JSON.parse(inspection.checklistItems) : null,
      photoPaths: inspection.photoPaths ? JSON.parse(inspection.photoPaths) : null,
    }

    return NextResponse.json(parsedInspection)
  } catch (error) {
    return handleAuthError(error)
  }
}

// DELETE /api/inspections/[id] - Delete an inspection (requires INSPECTION_DELETE permission)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.INSPECTION_DELETE)
    
    await db.inspection.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: 'Inspection deleted successfully' })
  } catch (error) {
    return handleAuthError(error)
  }
}
