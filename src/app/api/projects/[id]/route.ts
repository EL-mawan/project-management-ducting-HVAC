import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requirePermission, handleAuthError } from '@/lib/auth-helpers'
import { Permission } from '@/lib/permissions'

// GET /api/projects/[id] - Get a single project
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.PROJECT_VIEW)
    
    const project = await db.project.findUnique({
      where: { id: params.id },
      include: {
        manager: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
        ducting: true,
        welding: true,
        inspections: true,
        ncrs: true,
        documents: true,
      }
    })

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(project)
  } catch (error) {
    return handleAuthError(error)
  }
}

// PUT /api/projects/[id] - Update a project (requires PROJECT_EDIT permission)
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.PROJECT_EDIT)
    
    const body = await request.json()
    const {
      name,
      clientName,
      location,
      startDate,
      deadline,
      status,
      description,
      managerId
    } = body

    const project = await db.project.update({
      where: { id: params.id },
      data: {
        ...(name && { name }),
        ...(clientName && { clientName }),
        ...(location && { location }),
        ...(startDate && { startDate: new Date(startDate) }),
        ...(deadline && { deadline: new Date(deadline) }),
        ...(status && { status }),
        ...(description !== undefined && { description }),
        ...(managerId !== undefined && { managerId }),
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

    return NextResponse.json(project)
  } catch (error) {
    return handleAuthError(error)
  }
}

// DELETE /api/projects/[id] - Delete a project (requires PROJECT_DELETE permission)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.PROJECT_DELETE)
    
    await db.project.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: 'Project deleted successfully' })
  } catch (error) {
    return handleAuthError(error)
  }
}
