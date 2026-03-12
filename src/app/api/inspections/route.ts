import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requirePermission, handleAuthError } from '@/lib/auth-helpers'
import { Permission } from '@/lib/permissions'

// GET /api/inspections - Get all inspections
export async function GET(request: NextRequest) {
  try {
    await requirePermission(Permission.INSPECTION_VIEW)
    
    const searchParams = request.nextUrl.searchParams
    const projectId = searchParams.get('projectId')
    const ductingId = searchParams.get('ductingId')
    const inspectionType = searchParams.get('inspectionType')
    const result = searchParams.get('result')
    const search = searchParams.get('search')

    const where: any = {}

    if (projectId) {
      where.projectId = projectId
    }

    if (ductingId) {
      where.ductingId = ductingId
    }

    if (inspectionType && inspectionType !== 'all') {
      where.inspectionType = inspectionType
    }

    if (result && result !== 'all') {
      where.result = result
    }

    if (search) {
      where.OR = [
        { inspectorName: { contains: search, mode: 'insensitive' } },
        { remarks: { contains: search, mode: 'insensitive' } },
      ]
    }

    const inspections = await db.inspection.findMany({
      where,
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
            area: true,
          }
        },
        inspector: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      },
      orderBy: {
        inspectionDate: 'desc'
      }
    })

    return NextResponse.json(inspections)
  } catch (error) {
    return handleAuthError(error)
  }
}

// POST /api/inspections - Create new inspection (requires INSPECTION_CREATE or INSPECTION_PERFORM permission)
export async function POST(request: NextRequest) {
  try {
    // Inspectors can create inspections (perform action)
    const user = await requireAnyPermission([Permission.INSPECTION_CREATE, Permission.INSPECTION_PERFORM])
    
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
      leakageRate,
      projectId,
      ductingId,
      inspectorId
    } = body

    if (!inspectionType || !result || !inspectorName || !projectId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const inspection = await db.inspection.create({
      data: {
        inspectionType,
        inspectionDate: inspectionDate ? new Date(inspectionDate) : new Date(),
        result,
        inspectorName,
        checklistItems: checklistItems ? JSON.stringify(checklistItems) : null,
        remarks,
        photoPaths: photoPaths ? JSON.stringify(photoPaths) : null,
        temperature: temperature ? parseFloat(temperature) : null,
        pressure: pressure ? parseFloat(pressure) : null,
        leakageRate: leakageRate ? parseFloat(leakageRate) : null,
        projectId,
        ductingId,
        inspectorId: inspectorId || user.id,
      },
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

    return NextResponse.json(inspection, { status: 201 })
  } catch (error) {
    return handleAuthError(error)
  }
}
