import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { unlink } from 'fs/promises'
import path from 'path'
import { requirePermission, handleAuthError } from '@/lib/auth-helpers'
import { Permission } from '@/lib/permissions'

// GET /api/documents/[id] - Get a single document
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.DOCUMENT_VIEW)
    
    const document = await db.document.findUnique({
      where: { id: params.id },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            clientName: true,
          }
        }
      }
    })

    if (!document) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(document)
  } catch (error) {
    return handleAuthError(error)
  }
}

// PUT /api/documents/[id] - Update document metadata (requires DOCUMENT_UPLOAD permission)
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.DOCUMENT_UPLOAD)
    
    const body = await request.json()
    const { title, description, version } = body

    const document = await db.document.update({
      where: { id: params.id },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(version && { version }),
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

    return NextResponse.json(document)
  } catch (error) {
    return handleAuthError(error)
  }
}

// DELETE /api/documents/[id] - Delete a document (requires DOCUMENT_DELETE permission)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.DOCUMENT_DELETE)
    
    // Get document info first to delete the file
    const document = await db.document.findUnique({
      where: { id: params.id }
    })

    if (!document) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      )
    }

    // Delete the file from filesystem
    const filepath = path.join(process.cwd(), 'public', document.filePath)
    try {
      await unlink(filepath)
    } catch (fileError) {
      console.warn('File not found or could not be deleted:', fileError)
    }

    // Delete document from database
    await db.document.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: 'Document deleted successfully' })
  } catch (error) {
    return handleAuthError(error)
  }
}
