import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requirePermission, handleAuthError } from '@/lib/auth-helpers'
import { Permission } from '@/lib/permissions'

// GET /api/ncr - Get all NCRs
export async function GET(request: NextRequest) {
  try {
    await requirePermission(Permission.NCR_VIEW)
    
    const searchParams = request.nextUrl.searchParams
    const projectId = searchParams.get('projectId')
    const status = searchParams.get('status')
    const priority = searchParams.get('priority')
    const search = searchParams.get('search')

    const where: any = {}

    if (projectId) {
      where.projectId = projectId
    }

    if (status && status !== 'all') {
      where.status = status
    }

    if (priority && priority !== 'all') {
      where.priority = priority
    }

    if (search) {
      where.OR = [
        { ncrNumber: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { responsiblePerson: { contains: search, mode: 'insensitive' } },
      ]
    }

    const ncrs = await db.nCR.findMany({
      where,
      include: {
        project: {
          select: {
            id: true,
            name: true,
          }
        },
        raisedByUser: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      },
      orderBy: {
        raisedDate: 'desc'
      }
    })

    return NextResponse.json(ncrs)
  } catch (error) {
    return handleAuthError(error)
  }
}

// POST /api/ncr - Create new NCR (requires NCR_CREATE permission)
export async function POST(request: NextRequest) {
  try {
    const user = await requirePermission(Permission.NCR_CREATE)
    
    const body = await request.json()
    const {
      ncrNumber,
      description,
      rootCause,
      correctiveAction,
      responsiblePerson,
      status = 'OPEN',
      priority = 'Medium',
      notes,
      projectId,
      raisedById
    } = body

    if (!ncrNumber || !description || !rootCause || !correctiveAction || !responsiblePerson || !projectId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const ncr = await db.nCR.create({
      data: {
        ncrNumber,
        description,
        rootCause,
        correctiveAction,
        responsiblePerson,
        status,
        priority,
        notes,
        projectId,
        raisedById: raisedById || user.id,
        raisedBy: user.name,
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
          }
        },
        raisedByUser: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      }
    })

    return NextResponse.json(ncr, { status: 201 })
  } catch (error) {
    return handleAuthError(error)
  }
}
