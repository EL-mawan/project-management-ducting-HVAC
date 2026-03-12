'use server'

import { db } from '@/lib/db'
import { revalidatePath } from 'next/cache'

// Use types from @prisma/client if available, otherwise use any
// This helps avoid build errors if Prisma hasn't generated types yet
type ProjectStatus = any
type MaterialType = any
type WeldingType = any
type InspectionType = any
type InspectionResult = any
type NCRStatus = any

// --- Project Actions ---

export async function getProjects() {
  try {
    return await db.project.findMany({
      orderBy: { createdAt: 'desc' }
    })
  } catch (error) {
    console.error('Error fetching projects:', error)
    return []
  }
}

export async function createProject(data: any) {
  try {
    const project = await db.project.create({
      data: {
        name: data.name,
        clientName: data.clientName,
        location: data.location,
        startDate: new Date(data.startDate),
        deadline: new Date(data.deadline),
        status: data.status || 'PLANNING',
        description: data.description
      }
    })
    revalidatePath('/')
    return { success: true, project }
  } catch (error) {
    console.error('Error creating project:', error)
    return { success: false, error: 'Failed to create project' }
  }
}

export async function deleteProject(id: string) {
  try {
    await db.project.delete({ where: { id } })
    revalidatePath('/')
    return { success: true }
  } catch (error) {
    console.error('Error deleting project:', error)
    return { success: false, error: 'Failed to delete project' }
  }
}

// --- Ducting Actions ---

export async function getDucting() {
  try {
    return await db.ducting.findMany({
      include: { project: true },
      orderBy: { tagNumber: 'asc' }
    })
  } catch (error) {
    console.error('Error fetching ducting:', error)
    return []
  }
}

export async function createDucting(data: any) {
  try {
    const ducting = await db.ducting.create({
      data: {
        tagNumber: data.tagNumber,
        width: parseFloat(data.width),
        height: parseFloat(data.height),
        length: parseFloat(data.length),
        area: data.area,
        materialType: data.materialType as MaterialType,
        insulationType: data.insulationType,
        status: 'Pending',
        projectId: data.projectId
      }
    })
    revalidatePath('/')
    return { success: true, ducting }
  } catch (error) {
    console.error('Error creating ducting:', error)
    return { success: false, error: 'Failed to create ducting' }
  }
}

export async function deleteDucting(id: string) {
  try {
    await db.ducting.delete({ where: { id } })
    revalidatePath('/')
    return { success: true }
  } catch (error) {
    console.error('Error deleting ducting:', error)
    return { success: false, error: 'Failed to delete ducting' }
  }
}

// --- NCR Actions ---

export async function getNCRs() {
  try {
    return await db.nCR.findMany({
      include: { project: true },
      orderBy: { raisedDate: 'desc' }
    })
  } catch (error) {
    console.error('Error fetching NCRs:', error)
    return []
  }
}
// --- Welding Actions ---

export async function getWeldingRecords() {
  try {
    return await db.weldingRecord.findMany({
      include: { ducting: true, project: true },
      orderBy: { createdAt: 'desc' }
    })
  } catch (error) {
    console.error('Error fetching welding records:', error)
    return []
  }
}

export async function createWeldingRecord(data: any) {
  try {
    const record = await db.weldingRecord.create({
      data: {
        numberOfJoints: parseInt(data.numberOfJoints),
        weldingType: data.weldingType as WeldingType,
        welderName: data.welderName,
        inspectionStatus: 'PENDING',
        ductingId: data.ductingId,
        projectId: data.projectId
      }
    })
    revalidatePath('/')
    return { success: true, record }
  } catch (error) {
    console.error('Error creating welding record:', error)
    return { success: false, error: 'Failed' }
  }
}

// --- Inspection Actions ---

export async function getInspections() {
  try {
    return await db.inspection.findMany({
      include: { project: true, ducting: true },
      orderBy: { inspectionDate: 'desc' }
    })
  } catch (error) {
    console.error('Error fetching inspections:', error)
    return []
  }
}

export async function createInspection(data: any) {
  try {
    const inspection = await db.inspection.create({
      data: {
        inspectionType: data.inspectionType as InspectionType,
        result: data.result as InspectionResult,
        inspectorName: data.inspectorName,
        projectId: data.projectId,
        ductingId: data.ductingId,
        remarks: data.remarks,
        checklistItems: JSON.stringify(data.checklistItems || {}),
        photoPaths: JSON.stringify(data.photoPaths || [])
      }
    })
    revalidatePath('/')
    return { success: true, inspection }
  } catch (error) {
    console.error('Error creating inspection:', error)
    return { success: false, error: 'Failed' }
  }
}
export async function createNCR(data: any) {
  try {
    const ncr = await db.nCR.create({
      data: {
        ncrNumber: data.ncrNumber,
        description: data.description,
        rootCause: data.rootCause,
        correctiveAction: data.correctiveAction,
        responsiblePerson: data.responsiblePerson,
        status: data.status as NCRStatus || 'OPEN',
        priority: data.priority || 'Medium',
        projectId: data.projectId
      }
    })
    revalidatePath('/')
    return { success: true, ncr }
  } catch (error) {
    console.error('Error creating NCR:', error)
    return { success: false, error: 'Failed to create NCR' }
  }
}
