import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requirePermission, requireAnyPermission, handleAuthError } from '@/lib/auth-helpers'
import { Permission } from '@/lib/permissions'

// GET /api/ncr/[id] - Get a single NCR
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.NCR_VIEW)
    
    const ncr = await db.nCR.findUnique({
      where: { id: params.id },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            clientName: true,
            location: true,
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

    if (!ncr) {
      return NextResponse.json(
        { error: 'NCR not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(ncr)
  } catch (error) {
    return handleAuthError(error)
  }
}

// PUT /api/ncr/[id] - Update an NCR (requires NCR_EDIT or NCR_CLOSE permission)
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Both editors and those who can close NCRs can update
    await requireAnyPermission([Permission.NCR_EDIT, Permission.NCR_CLOSE])
    
    const body = await request.json()
    const {
      description,
      rootCause,
      correctiveAction,
      responsiblePerson,
      status,
      priority,
      notes,
      closedDate,
      verifiedBy
    } = body

    const ncr = await db.nCR.update({
      where: { id: params.id },
      data: {
        ...(description && { description }),
        ...(rootCause && { rootCause }),
        ...(correctiveAction && { correctiveAction }),
        ...(responsiblePerson && { responsiblePerson }),
        ...(status && { status }),
        ...(priority && { priority }),
        ...(notes !== undefined && { notes }),
        ...(closedDate !== undefined && { closedDate: closedDate ? new Date(closedDate) : null }),
        ...(verifiedBy !== undefined && { verifiedBy }),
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

    return NextResponse.json(ncr)
  } catch (error) {
    return handleAuthError(error)
  }
}

// DELETE /api/ncr/[id] - Delete an NCR (requires NCR_DELETE permission)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.NCR_DELETE)
    
    await db.nCR.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: 'NCR deleted successfully' })
  } catch (error) {
    return handleAuthError(error)
  }
}
