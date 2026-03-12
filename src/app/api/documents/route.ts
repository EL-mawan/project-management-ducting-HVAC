import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { writeFile } from 'fs/promises'
import path from 'path'
import { requirePermission, handleAuthError } from '@/lib/auth-helpers'
import { Permission } from '@/lib/permissions'

// GET /api/documents - Get all documents
export async function GET(request: NextRequest) {
  try {
    await requirePermission(Permission.DOCUMENT_VIEW)
    
    const searchParams = request.nextUrl.searchParams
    const projectId = searchParams.get('projectId')
    const documentType = searchParams.get('documentType')
    const search = searchParams.get('search')

    const where: any = {}

    if (projectId) {
      where.projectId = projectId
    }

    if (documentType && documentType !== 'all') {
      where.documentType = documentType
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { fileName: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ]
    }

    const documents = await db.document.findMany({
      where,
      include: {
        project: {
          select: {
            id: true,
            name: true,
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json(documents)
  } catch (error) {
    return handleAuthError(error)
  }
}

// POST /api/documents - Upload a new document (requires DOCUMENT_UPLOAD permission)
export async function POST(request: NextRequest) {
  try {
    const user = await requirePermission(Permission.DOCUMENT_UPLOAD)
    
    const formData = await request.formData()
    const file = formData.get('file') as File
    const title = formData.get('title') as string
    const documentType = formData.get('documentType') as string
    const projectId = formData.get('projectId') as string
    const description = formData.get('description') as string

    if (!file || !title || !documentType || !projectId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Generate unique filename
    const timestamp = Date.now()
    const filename = `${timestamp}-${file.name}`
    const uploadDir = path.join(process.cwd(), 'public', 'uploads')
    const filepath = path.join(uploadDir, filename)

    // Convert file to buffer and save
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(filepath, buffer)

    // Create document record in database
    const document = await db.document.create({
      data: {
        title,
        fileName: file.name,
        filePath: `/uploads/${filename}`,
        fileSize: file.size,
        fileType: file.type,
        documentType,
        projectId,
        description,
        uploadedBy: user.name,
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

    return NextResponse.json(document, { status: 201 })
  } catch (error) {
    return handleAuthError(error)
  }
}
