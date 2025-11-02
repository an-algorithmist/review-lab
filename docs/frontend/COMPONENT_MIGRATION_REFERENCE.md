# Material UI to Tailwind/shadcn Migration Reference

Quick reference guide for converting Material UI components to Tailwind CSS + shadcn/ui.

---

## Layout Components

### Container
```jsx
// OLD (Material UI)
<Container maxWidth="lg">
  Content
</Container>

// NEW (Tailwind)
<div className="container mx-auto px-4 max-w-7xl">
  Content
</div>
```

### Grid
```jsx
// OLD
<Grid container spacing={3}>
  <Grid item xs={12} md={6}>
    Content
  </Grid>
</Grid>

// NEW
<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
  <div>Content</div>
</div>
```

### Box
```jsx
// OLD
<Box p={4} mt={2}>
  Content
</Box>

// NEW
<div className="p-8 mt-4">
  Content
</div>
```

### Paper
```jsx
// OLD
<Paper elevation={3}>
  Content
</Paper>

// NEW
import { Card } from '@/components/ui/card'

<Card className="shadow-smooth-lg">
  Content
</Card>
```

---

## Typography

### Typography Component
```jsx
// OLD
<Typography variant="h1" color="primary">
  Heading
</Typography>

// NEW
<h1 className="text-5xl font-bold text-apple-blue">
  Heading
</h1>
```

### Variants Mapping
```
h1      → text-6xl font-bold
h2      → text-5xl font-bold
h3      → text-4xl font-semibold
h4      → text-3xl font-semibold
h5      → text-2xl font-medium
h6      → text-xl font-medium
body1   → text-base
body2   → text-sm
caption → text-xs text-gray-600
```

---

## Form Components

### TextField
```jsx
// OLD
<TextField
  label="Email"
  variant="outlined"
  fullWidth
  error={!!errors.email}
  helperText={errors.email}
/>

// NEW
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

<div className="space-y-2">
  <Label htmlFor="email">Email</Label>
  <Input
    id="email"
    type="email"
    className={cn(
      errors.email && "border-red-500 focus:ring-red-500"
    )}
  />
  {errors.email && (
    <p className="text-sm text-red-500">{errors.email}</p>
  )}
</div>
```

### Button
```jsx
// OLD
<Button
  variant="contained"
  color="primary"
  size="large"
  startIcon={<AddIcon />}
>
  Add Project
</Button>

// NEW
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'

<Button className="bg-gradient-blue hover:scale-105 transition-transform">
  <Plus className="w-4 h-4 mr-2" />
  Add Project
</Button>
```

### Select
```jsx
// OLD
<FormControl variant="outlined" fullWidth>
  <InputLabel>Status</InputLabel>
  <Select value={status} onChange={handleChange}>
    <MenuItem value="all">All</MenuItem>
    <MenuItem value="active">Active</MenuItem>
  </Select>
</FormControl>

// NEW
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

<Select value={status} onValueChange={setStatus}>
  <SelectTrigger className="w-full">
    <SelectValue placeholder="Select status" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="all">All</SelectItem>
    <SelectItem value="active">Active</SelectItem>
  </SelectContent>
</Select>
```

---

## Data Display

### Card
```jsx
// OLD
<Card>
  <CardContent>
    <Typography variant="h5">Title</Typography>
    <Typography variant="body2">Description</Typography>
  </CardContent>
  <CardActions>
    <Button>View</Button>
  </CardActions>
</Card>

// NEW
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

<Card className="hover:shadow-smooth-lg transition-shadow">
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent>
    <p className="text-sm text-apple-gray-600">Description</p>
  </CardContent>
  <CardFooter>
    <Button>View</Button>
  </CardFooter>
</Card>
```

### Chip
```jsx
// OLD
<Chip 
  label="Active" 
  color="primary" 
  size="small"
/>

// NEW
import { Badge } from '@/components/ui/badge'

<Badge className="bg-gradient-blue">
  Active
</Badge>
```

### Divider
```jsx
// OLD
<Divider />

// NEW
<hr className="border-t border-apple-gray-200 my-4" />
// OR
<div className="h-px bg-gradient-to-r from-transparent via-apple-gray-300 to-transparent" />
```

### Table
```jsx
// OLD
<TableContainer component={Paper}>
  <Table>
    <TableHead>
      <TableRow>
        <TableCell>Name</TableCell>
      </TableRow>
    </TableHead>
    <TableBody>
      <TableRow>
        <TableCell>John</TableCell>
      </TableRow>
    </TableBody>
  </Table>
</TableContainer>

// NEW
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'

<div className="rounded-lg border border-apple-gray-200 overflow-hidden">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Name</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow className="hover:bg-apple-gray-50">
        <TableCell>John</TableCell>
      </TableRow>
    </TableBody>
  </Table>
</div>
```

---

## Feedback Components

### CircularProgress
```jsx
// OLD
<CircularProgress />

// NEW
import { Loader2 } from 'lucide-react'

<Loader2 className="w-6 h-6 animate-spin text-apple-blue" />
```

### Alert
```jsx
// OLD
<Alert severity="success">
  <AlertTitle>Success</AlertTitle>
  This is a success message
</Alert>

// NEW
// Use react-hot-toast (already in project)
import toast from 'react-hot-toast'

toast.success('This is a success message', {
  className: 'glass',
  icon: '✅',
})
```

---

## Navigation Components

### AppBar & Toolbar
```jsx
// OLD
<AppBar position="static">
  <Toolbar>
    <Typography variant="h6">Title</Typography>
  </Toolbar>
</AppBar>

// NEW
<nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/20">
  <div className="container mx-auto px-4">
    <div className="flex items-center justify-between h-16">
      <h1 className="text-xl font-semibold">Title</h1>
    </div>
  </div>
</nav>
```

### Menu
```jsx
// OLD
<Menu
  anchorEl={anchorEl}
  open={Boolean(anchorEl)}
  onClose={handleClose}
>
  <MenuItem onClick={handleProfile}>Profile</MenuItem>
  <MenuItem onClick={handleLogout}>Logout</MenuItem>
</Menu>

// NEW
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="ghost">Menu</Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end">
    <DropdownMenuItem onClick={handleProfile}>
      Profile
    </DropdownMenuItem>
    <DropdownMenuItem onClick={handleLogout}>
      Logout
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

### Tabs
```jsx
// OLD
<Tabs value={value} onChange={handleChange}>
  <Tab label="Tab 1" />
  <Tab label="Tab 2" />
</Tabs>

// NEW
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'

<Tabs value={value} onValueChange={setValue}>
  <TabsList>
    <TabsTrigger value="tab1">Tab 1</TabsTrigger>
    <TabsTrigger value="tab2">Tab 2</TabsTrigger>
  </TabsList>
  <TabsContent value="tab1">Content 1</TabsContent>
  <TabsContent value="tab2">Content 2</TabsContent>
</Tabs>
```

---

## Icons

### Material Icons → Lucide React
```jsx
// OLD
import AddIcon from '@material-ui/icons/Add'
import DeleteIcon from '@material-ui/icons/Delete'
import EditIcon from '@material-ui/icons/Edit'

// NEW
import { Plus, Trash2, Edit } from 'lucide-react'

// Usage
<Plus className="w-5 h-5" />
```

### Common Icon Mappings
```
Add          → Plus
Delete       → Trash2
Edit         → Edit
Close        → X
Check        → Check
Arrow*       → Arrow*
Home         → Home
Person       → User
Settings     → Settings
Search       → Search
Menu         → Menu
Visibility   → Eye
VisibilityOff → EyeOff
Download     → Download
Upload       → Upload
Save         → Save
```

---

## Styling Patterns

### makeStyles → Tailwind
```jsx
// OLD
const useStyles = makeStyles((theme) => ({
  root: {
    padding: theme.spacing(4),
    backgroundColor: theme.palette.background.paper,
  },
  title: {
    color: theme.palette.primary.main,
    marginBottom: theme.spacing(2),
  },
}))

const classes = useStyles()
<div className={classes.root}>
  <h1 className={classes.title}>Title</h1>
</div>

// NEW
<div className="p-8 bg-white">
  <h1 className="text-apple-blue mb-4">Title</h1>
</div>
```

### Theme Colors
```
primary.main      → apple-blue
primary.light     → apple-blue-light
secondary.main    → purple-600
error.main        → apple-red
warning.main      → apple-orange
success.main      → apple-green
text.primary      → apple-gray-900
text.secondary    → apple-gray-600
background.paper  → white
background.default → apple-gray-50
```

### Spacing
```
theme.spacing(1)  → p-2 (8px)
theme.spacing(2)  → p-4 (16px)
theme.spacing(3)  → p-6 (24px)
theme.spacing(4)  → p-8 (32px)
theme.spacing(8)  → p-16 (64px)
```

---

## Common Patterns

### Loading State
```jsx
// OLD
{loading ? <CircularProgress /> : <Content />}

// NEW
import { Loader2 } from 'lucide-react'

{loading ? (
  <div className="flex items-center justify-center p-8">
    <Loader2 className="w-8 h-8 animate-spin text-apple-blue" />
  </div>
) : (
  <Content />
)}
```

### Error State
```jsx
// OLD
{error && (
  <Alert severity="error">
    {error}
  </Alert>
)}

// NEW
{error && (
  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
    <p className="text-sm text-red-700">{error}</p>
  </div>
)}
```

### Empty State
```jsx
// OLD
{items.length === 0 && (
  <Paper>
    <Typography>No items found</Typography>
  </Paper>
)}

// NEW
{items.length === 0 && (
  <div className="text-center p-12 glass rounded-3xl">
    <p className="text-apple-gray-600">No items found</p>
  </div>
)}
```

---

## Animation Additions (GSAP)

### Fade In
```jsx
import { useGSAP } from '@/hooks/useGSAP'

const { animateFrom } = useGSAP()

useEffect(() => {
  animateFrom('.card', { opacity: 0, y: 30, duration: 0.6 })
}, [])
```

### Stagger Animation
```jsx
useEffect(() => {
  gsap.from('.list-item', {
    opacity: 0,
    y: 20,
    stagger: 0.1,
    duration: 0.5
  })
}, [items])
```

### Scroll Animation
```jsx
useEffect(() => {
  gsap.from('.section', {
    scrollTrigger: {
      trigger: '.section',
      start: 'top 80%',
    },
    y: 50,
    opacity: 0,
    duration: 0.8
  })
}, [])
```

---

## Quick Reference

### Responsive Breakpoints
```
xs: 0px      → default (mobile-first)
sm: 600px    → sm:
md: 960px    → md:
lg: 1280px   → lg:
xl: 1920px   → xl:
```

### Color Utilities
```
.bg-gradient-blue      # Blue to purple gradient
.text-gradient-blue    # Text with gradient
.glass                 # Glassmorphism effect
.shadow-smooth         # Subtle shadow
.shadow-smooth-lg      # Larger shadow
```

### Animation Utilities
```
.transition-apple      # Apple-style transition
.animate-fade-in       # Fade in animation
.animate-scale-in      # Scale in animation
.hover:scale-105       # Hover scale effect
```

---

## Resources

- [Tailwind CSS Docs](https://tailwindcss.com/docs)
- [shadcn/ui Components](https://ui.shadcn.com/docs/components)
- [Lucide Icons](https://lucide.dev/)
- [GSAP Docs](https://greensock.com/docs/)

---

**Pro Tip:** Use VS Code's Tailwind CSS IntelliSense extension for autocomplete!
