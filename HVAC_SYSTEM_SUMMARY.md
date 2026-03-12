# HVAC Ducting Project Management System

## Overview

A comprehensive web-based project management system designed for mechanical contractors and quality control teams to manage HVAC ducting fabrication, installation, inspection, and documentation.

## Technology Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4
- **UI Components**: shadcn/ui (New York style)
- **Database**: SQLite with Prisma ORM
- **State Management**: React hooks (client-side state)
- **Icons**: Lucide React

## System Modules

### 1. Dashboard
- **Project Overview**: High-level view of all projects
- **Statistics Cards**:
  - Total ducts installed
  - Total inspections completed
  - Open NCRs
  - Pending inspections
- **Progress Charts**:
  - Duct installation progress
  - Inspection completion rate
  - NCR resolution rate
- **Recent Activity**: Latest inspections, NCRs, and fabrications
- **Upcoming Deadlines**: Projects with deadlines in next 30 days

### 2. Project Management
- Create, view, update, and delete HVAC projects
- **Project Details**:
  - Project name
  - Client name
  - Location
  - Start date and deadline
  - Status (Planning / On-going / Completed / On Hold)
  - Project description
  - Project manager assignment
- **Filtering**: Search by name, client, location; filter by status
- **Project Count**: Shows total, ongoing, and completed projects

### 3. Ducting Data Management
- Track all duct specifications and installation status
- **Duct Information**:
  - Tag number (unique identifier)
  - Dimensions (Width × Height × Length in mm)
  - Area / Room (Battery Room, Switchgear Room, AHU Room, etc.)
  - Material type (GI, Stainless Steel, Aluminum, Pre-insulated)
  - Insulation type
  - Fabrication date
  - Installation date
  - Status (Pending, Fabricated, Installed)
  - Notes
- **Filtering**: Search by tag number, area; filter by status
- **Integration**: Linked to welding records and inspections

### 4. Welding & Joint Records
- Track all welding activities and inspections
- **Welding Information**:
  - Number of joints
  - Welding type (MIG, TIG, STICK, FLUX_CORE, SPOT)
  - Welder name and ID
  - Inspection status (Pending, Passed, Failed, Rework Required)
  - Welding map (PDF/drawing upload)
  - Inspection date and inspector name
  - Notes
- **Filtering**: Search by welder name, type; filter by inspection status
- **Quality Control**: Track passed/failed rates

### 5. Inspection & QC Module
- Comprehensive quality control and inspection tracking
- **Inspection Types**:
  - Visual inspection
  - Dimensional inspection
  - Leakage inspection
  - Insulation inspection
  - Welding inspection
- **Inspection Details**:
  - Inspection date
  - Result (Pass, Fail, Conditional Pass)
  - Inspector name
  - Checklist items (JSON)
  - Remarks and notes
  - Photo paths (JSON array for multiple photos)
  - Testing parameters (temperature, pressure, leakage rate)
- **Filtering**: Search by inspector, remarks; filter by type and result
- **Documentation**: Photo upload support for evidence

### 6. NCR (Non-Conformance Report) Management
- Track and manage quality issues
- **NCR Details**:
  - NCR number (unique)
  - Description of non-conformance
  - Root cause analysis
  - Corrective action plan
  - Responsible person
  - Status (Open, Under Review, In Progress, Closed)
  - Priority (Low, Medium, High, Critical)
  - Raised date and closed date
  - Raised by user
  - Notes
- **Workflow**: Track from creation to resolution
- **Filtering**: Search by NCR number, description, person; filter by status and priority
- **Visual Indicators**: Color-coded cards based on status

### 7. Document Management
- Centralized repository for all project documents
- **Document Types**:
  - Drawings (DWG, PDF)
  - Welding maps
  - Inspection reports
  - Method statements
  - ITP (Inspection Test Plans)
  - Certificates
  - Photos
  - Other
- **Document Details**:
  - Title and filename
  - File path and size
  - File type (MIME)
  - Version control
  - Uploaded by
  - Description
- **Features**:
  - File upload to server
  - Download capability
  - Metadata tracking
- **Filtering**: Search by title, filename; filter by document type

### 8. Progress Tracking
- Visual progress monitoring and reporting
- **Installation Progress by Area**:
  - Breakdown by area/room
  - Progress bars showing completion percentage
  - Total, installed, fabricated, pending counts
- **Weekly Progress**:
  - Last 8 weeks of activity
  - Ducts installed per week
  - Inspections completed per week
- **Overall Project Status**:
  - Total ducts and installed count
  - Inspection statistics (total, passed, failed)
  - NCR statistics (total, open, closed)
  - Welding records (total, passed, failed, pending)
  - Key metrics: overall progress, inspection pass rate, welding pass rate, NCR resolution rate

### 9. Reporting
- Generate comprehensive project reports
- **Report Types**:
  - Duct Installation Report
  - Inspection Report
  - Welding Report
  - NCR Report
  - Project Progress Report
  - Weekly Summary
- **Export Formats**: PDF and Excel
- **UI**: Card-based interface with download buttons

### 10. Search & Filter
- Consistent filtering across all modules
- **Search**: Text-based search on relevant fields
- **Filters**:
  - By project
  - By area/room
  - By status
  - By date range
  - By inspection type
  - By inspection result
  - By document type
  - By priority
- **Real-time**: Instant filtering as user types/selects

## Database Schema

### Tables/Models

1. **Users**: User accounts with roles (Admin, Project Manager, Inspector, Fabricator, Installer, Viewer)
2. **Projects**: HVAC projects with client info, dates, status, and manager assignment
3. **Ducting**: Duct specifications, dimensions, materials, installation status
4. **WeldingRecords**: Welding activities, joint counts, inspection status
5. **Inspections**: QC inspections with photos, test results, checklists
6. **NCRs**: Non-conformance reports with root cause and corrective actions
7. **Documents**: File uploads with metadata and version control

### Relationships
- Projects have many: Ducting, WeldingRecords, Inspections, NCRs, Documents
- Ducting have many: WeldingRecords, Inspections
- Users can manage projects, perform inspections, raise NCRs
- All child records cascade delete when parent is deleted

## API Endpoints

### Projects
- `GET /api/projects` - List all projects (with filters)
- `POST /api/projects` - Create new project
- `GET /api/projects/[id]` - Get single project details
- `PUT /api/projects/[id]` - Update project
- `DELETE /api/projects/[id]` - Delete project

### Ducting
- `GET /api/ducting` - List all ducting records (with filters)
- `POST /api/ducting` - Create new ducting record
- `GET /api/ducting/[id]` - Get single ducting record
- `PUT /api/ducting/[id]` - Update ducting record
- `DELETE /api/ducting/[id]` - Delete ducting record

### Welding Records
- `GET /api/welding` - List all welding records (with filters)
- `POST /api/welding` - Create new welding record
- `GET /api/welding/[id]` - Get single welding record
- `PUT /api/welding/[id]` - Update welding record
- `DELETE /api/welding/[id]` - Delete welding record

### Inspections
- `GET /api/inspections` - List all inspections (with filters)
- `POST /api/inspections` - Create new inspection
- `GET /api/inspections/[id]` - Get single inspection
- `PUT /api/inspections/[id]` - Update inspection
- `DELETE /api/inspections/[id]` - Delete inspection

### NCRs
- `GET /api/ncr` - List all NCRs (with filters)
- `POST /api/ncr` - Create new NCR
- `GET /api/ncr/[id]` - Get single NCR
- `PUT /api/ncr/[id]` - Update NCR
- `DELETE /api/ncr/[id]` - Delete NCR

### Documents
- `GET /api/documents` - List all documents (with filters)
- `POST /api/documents` - Upload new document
- `GET /api/documents/[id]` - Get single document
- `PUT /api/documents/[id]` - Update document metadata
- `DELETE /api/documents/[id]` - Delete document

### Dashboard & Progress
- `GET /api/dashboard/stats` - Get dashboard statistics and summary
- `GET /api/progress` - Get detailed progress tracking data

## UI/UX Features

### Design
- **Professional Industrial Theme**: Clean, data-focused interface
- **Responsive Design**: Optimized for desktop and tablet use
- **High Contrast**: Suitable for various lighting conditions in construction sites
- **Consistent Styling**: Using shadcn/ui components with unified design tokens

### Navigation
- **Fixed Sidebar Navigation**: Easy access to all modules
- **Tab-based Navigation**: Single-page application feel
- **Active State Indication**: Clear visual feedback on current module

### Interactive Elements
- **Modal Dialogs**: For creating/editing records
- **Progress Bars**: Visual progress indicators
- **Status Badges**: Color-coded status indicators
- **Search & Filter**: Real-time filtering capabilities
- **Responsive Tables**: Scrollable with consistent styling
- **Form Validation**: Required field indicators
- **Date Pickers**: Calendar-based date selection

### Accessibility
- **Semantic HTML**: Proper use of headings, buttons, etc.
- **Keyboard Navigation**: All interactive elements accessible via keyboard
- **Clear Labels**: Form fields have associated labels
- **Color Contrast**: WCAG AA compliant color ratios
- **Focus Indicators**: Visible focus states for keyboard navigation

## File Structure

```
/home/z/my-project/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── projects/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/route.ts
│   │   │   ├── ducting/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/route.ts
│   │   │   ├── welding/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/route.ts
│   │   │   ├── inspections/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/route.ts
│   │   │   ├── ncr/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/route.ts
│   │   │   ├── documents/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/route.ts
│   │   │   ├── dashboard/
│   │   │   │   └── stats/route.ts
│   │   │   └── progress/
│   │   │       └── route.ts
│   │   └── page.tsx
│   ├── components/ui/
│   │   └── (shadcn/ui components)
│   └── lib/
│       └── db.ts
├── prisma/
│   └── schema.prisma
├── public/
│   └── uploads/
└── db/
    └── custom.db
```

## Current Status

### Completed ✅
1. ✅ Database schema design with Prisma ORM
2. ✅ Dashboard UI with stats and progress charts
3. ✅ Project Management module (CRUD operations)
4. ✅ Ducting Data Management module
5. ✅ Welding & Joint Record tracking
6. ✅ Inspection & QC Module
7. ✅ NCR Management system
8. ✅ Document Management with file upload
9. ✅ Progress Tracking with visual charts
10. ✅ Reporting system UI (PDF/Excel generation interface)
11. ✅ Search & Filter functionality
12. ✅ Backend API routes for all modules

### Pending ⏳
1. ⏳ Role-Based Access Control (RBAC) authentication
2. ⏳ Actual PDF/Excel report generation (backend)
3. ⏳ Photo upload handling in inspections
4. ⏳ Welding map upload functionality

## Next Steps

To complete the system fully, consider implementing:

1. **Authentication & Authorization**:
   - Implement NextAuth.js for authentication
   - Add role-based access control
   - Protect API routes based on user roles

2. **Report Generation**:
   - Implement PDF generation using reportlab or similar
   - Implement Excel export using openpyxl or similar
   - Add report templates and customization options

3. **File Upload Enhancements**:
   - Add file type validation
   - Implement file size limits
   - Add virus scanning for uploaded files
   - Support bulk uploads

4. **Real-time Updates**:
   - Implement WebSocket or Server-Sent Events for real-time updates
   - Add notifications for important events
   - Enable collaborative features

5. **Mobile Optimization**:
   - Enhance mobile responsiveness
   - Add touch-optimized interactions
   - Implement offline support

6. **Advanced Features**:
   - Email notifications for NCRs and deadlines
   - Calendar integration
   - Advanced reporting and analytics
   - Integration with other construction management systems

## Usage

### Development
```bash
# Install dependencies
bun install

# Run development server (auto-started)
bun run dev

# Check code quality
bun run lint
```

### Database
```bash
# Push schema changes to database
bun run db:push

# Generate Prisma Client
bun run db:generate
```

### Access
- Open the application in the Preview Panel on the right
- Or click "Open in New Tab" above the Preview Panel

## License

This is a custom-built HVAC Ducting Project Management System developed for mechanical contractors and quality control teams.
