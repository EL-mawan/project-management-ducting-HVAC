import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requirePermission, handleAuthError } from '@/lib/auth-helpers'
import { Permission } from '@/lib/permissions'

// GET /api/welding - Get all welding records
export async function GET(request: NextRequest) {
  try {
    await requirePermission(Permission.WELDING_VIEW)
    
    const searchParams = request.nextUrl.searchParams
    const projectId = searchParams.get('projectId')
    const ductingId = searchParams.get('ductingId')
    const status = searchParams.get('status')
    const search = searchParams.get('search')

    const where: any = {}

    if (projectId) {
      where.projectId = projectId
    }

    if (ductingId) {
      where.ductingId = ductingId
    }

    if (status && status !== 'all') {
      where.inspectionStatus = status
    }

    if (search) {
      where.OR = [
        { welderName: { contains: search, mode: 'insensitive' } },
        { weldingType: { contains: search, mode: 'insensitive' } },
      ]
    }

    const weldingRecords = await db.weldingRecord.findMany({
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
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json(weldingRecords)
  } catch (error) {
    return handleAuthError(error)
  }
}

// POST /api/welding - Create new welding record (requires WELDING_CREATE permission)
export async function POST(request: NextRequest) {
  try {
    await requirePermission(Permission.WELDING_CREATE)
    
    const body = await request.json()
    const {
      numberOfJoints,
      weldingType,
      welderName,
      welderId,
      inspectionStatus = 'PENDING',
      weldingMapPath,
      inspectionDate,
      inspectorName,
      notes,
      projectId,
      ductingId
    } = body

    if (!numberOfJoints || !weldingType || !welderName || !projectId || !ductingId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const weldingRecord = await db.weldingRecord.create({
      data: {
        numberOfJoints: parseInt(numberOfJoints),
        weldingType,
        welderName,
        welderId,
        inspectionStatus,
        weldingMapPath,
        inspectionDate: inspectionDate ? new Date(inspectionDate) : null,
        inspectorName,
        notes,
        projectId,
        ductingId,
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
        }
      }
    })

    return NextResponse.json(weldingRecord, { status: 201 })
  } catch (error) {
    return handleAuthError(error)
  }
}
