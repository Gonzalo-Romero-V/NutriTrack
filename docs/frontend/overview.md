# Frontend - NutriTrack

## Tecnologías

### Stack Principal
- **Next.js 16** - Framework React con App Router
- **React 19** - Biblioteca de UI
- **TypeScript 5** - Tipado estático
- **Tailwind CSS v4** - Framework de utilidades CSS

### Componentes UI
- **shadcn/ui** - Componentes reutilizables
- **Radix UI** - Primitivos accesibles
- **Lucide React** - Iconos modernos

### Utilidades
- **class-variance-authority** - Variantes de componentes
- **clsx** + **tailwind-merge** - Manejo de clases CSS

## Estructura

```
frontend/
├── app/
│   ├── layout.tsx          # Layout raíz con Poppins
│   ├── page.tsx            # Página principal
│   └── globals.css        # Variables CSS y estilos globales
├── components/
│   ├── ui/                 # Componentes base reutilizables
│   │   ├── button.tsx
│   │   ├── logo.tsx
│   │   ├── logo-combined.tsx
│   │   ├── container.tsx
│   │   ├── nav-link.tsx
│   │   ├── footer-link.tsx
│   │   └── footer-section.tsx
│   ├── layout/             # Componentes de layout
│   │   ├── Header.tsx
│   │   └── Footer.tsx
│   └── sections/           # Secciones de página
│       └── Hero.tsx
└── lib/
    ├── constants.ts        # Constantes (logos, app name)
    └── utils.ts            # Utilidades (cn helper)
```

## Estilos

### Tipografía
- **Fuente**: Poppins (Google Fonts)
- **Pesos**: 300, 400, 500, 600, 700
- **Variable CSS**: `--font-poppins`

### Colores

#### Primario
- **Color de marca**: `#57b1a5`
- Escala completa: `primary-50` a `primary-900`
- Uso principal: `primary-500` (#57b1a5)

#### Semánticos
- Success: `#10b981`
- Warning: `#f59e0b`
- Error: `#ef4444`
- Info: `#3b82f6`

#### Neutros
- Escala: `neutral-50` a `neutral-900`
- Textos: `neutral-600`, `neutral-700`, `neutral-900`

### Componentes Base

#### Logo
- Variantes: `logotipo`, `isotipo`, `isologotipo`
- Colores: `primary`, `neutral`, `white`
- Tamaños: `sm`, `md`, `lg`, `xl`, `xxl`
- SVGs con colores directos (sin filtros CSS)

#### Botones
- Variantes: `default`, `outline`, `ghost`, `secondary`
- Tamaños: `sm`, `md`, `lg`
- Integración con shadcn/ui

### Principios de Diseño
- Minimalismo: Código limpio y funcional
- Mobile-first: Diseño responsive
- Accesibilidad: Contraste adecuado y estados focus
- Moderno: Espaciado generoso, tipografía clara
