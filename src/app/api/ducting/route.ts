import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requirePermission, handleAuthError } from '@/lib/auth-helpers'
import { Permission } from '@/lib/permissions'

// GET /api/ducting - Get all ducting data
export async function GET(request: NextRequest) {
  try {
    await requirePermission(Permission.DUCTING_VIEW)
    
    const searchParams = request.nextUrl.searchParams
    const projectId = searchParams.get('projectId')
    const area = searchParams.get('area')
    const status = searchParams.get('status')
    const search = searchParams.get('search')

    const where: any = {}

    if (projectId) {
      where.projectId = projectId
    }

    if (area && area !== 'all') {
      where.area = area
    }

    if (status && status !== 'all') {
      where.status = status
    }

    if (search) {
      where.OR = [
        { tagNumber: { contains: search, mode: 'insensitive' } },
        { area: { contains: search, mode: 'insensitive' } },
      ]
    }

    const ducting = await db.ducting.findMany({
      where,
      include: {
        project: {
          select: {
            id: true,
            name: true,
          }
        },
        weldingRecords: true,
        inspections: true,
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json(ducting)
  } catch (error) {
    return handleAuthError(error)
  }
}

// POST /api/ducting - Create new ducting record (requires DUCTING_CREATE permission)
export async function POST(request: NextRequest) {
  try {
    await requirePermission(Permission.DUCTING_CREATE)
    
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
      status = 'Pending',
      notes,
      projectId
    } = body

    if (!tagNumber || !width || !height || !length || !area || !materialType || !projectId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const ducting = await db.ducting.create({
      data: {
        tagNumber,
        width: parseFloat(width),
        height: parseFloat(height),
        length: parseFloat(length),
        area,
        materialType,
        insulationType,
        fabricationDate: fabricationDate ? new Date(fabricationDate) : null,
        installationDate: installationDate ? new Date(installationDate) : null,
        status,
        notes,
        projectId,
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
          }
        }
      }
    })

    return NextResponse.json(ducting, { status: 201 })
  } catch (error) {
    return handleAuthError(error)
  }
}
