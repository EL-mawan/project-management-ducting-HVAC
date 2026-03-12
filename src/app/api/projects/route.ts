import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { withAuth, withAnyPermission, withPermission, requireAuth, handleAuthError } from '@/lib/auth-helpers'
import { Permission } from '@/lib/permissions'

// GET /api/projects - Get all projects
export async function GET(request: NextRequest) {
  try {
    // Require authentication
    await requireAuth()
    
    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status')
    const search = searchParams.get('search')

    const where: any = {}

    if (status && status !== 'all') {
      where.status = status
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { clientName: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
      ]
    }

    const projects = await db.project.findMany({
      where,
      include: {
        manager: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
        _count: {
          select: {
            ducting: true,
            inspections: true,
            ncrs: true,
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json(projects)
  } catch (error) {
    return handleAuthError(error)
  }
}

// POST /api/projects - Create a new project (requires PROJECT_CREATE permission)
export async function POST(request: NextRequest) {
  try {
    const user = await requirePermission(Permission.PROJECT_CREATE)
    
    const body = await request.json()
    const {
      name,
      clientName,
      location,
      startDate,
      deadline,
      status = 'PLANNING',
      description,
      managerId
    } = body

    if (!name || !clientName || !location || !startDate || !deadline) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const project = await db.project.create({
      data: {
        name,
        clientName,
        location,
        startDate: new Date(startDate),
        deadline: new Date(deadline),
        status,
        description,
        managerId,
      },
      include: {
        manager: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      }
    })

    return NextResponse.json(project, { status: 201 })
  } catch (error) {
    return handleAuthError(error)
  }
}
