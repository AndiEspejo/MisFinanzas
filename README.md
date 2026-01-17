# 💰 MisFinanzas

Una aplicación móvil de finanzas personales construida con React Native y Expo, diseñada para ayudarte a gestionar tus gastos, ingresos, tarjetas de crédito y cuentas de ahorro de manera sencilla y eficiente.

![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-07405E?style=for-the-badge&logo=sqlite&logoColor=white)

## ✨ Características

### 📊 Dashboard
- Resumen visual de gastos del mes actual
- Gráfico de torta por categorías
- Vista rápida de deudas en tarjetas y ahorros totales
- Acceso rápido para agregar nuevos gastos

### 💸 Gestión de Gastos
- Registro de gastos con categorías personalizadas
- Soporte multi-moneda (COP/USD)
- Filtros por fecha, categoría y método de pago
- Asociación con tarjetas de crédito o cuentas de ahorro
- Gastos recurrentes

### 💵 Gestión de Ingresos
- Registro de ingresos por tipo (salario, freelance, inversiones, etc.)
- Asociación directa con cuentas de ahorro
- Selector de fecha personalizado
- Ingresos recurrentes

### 💳 Tarjetas de Crédito
- Gestión de múltiples tarjetas
- Seguimiento de saldo y límite de crédito
- Configuración de fechas de corte y pago
- Recordatorios de pago (notificaciones)
- Colores personalizados por tarjeta

### 🏦 Cuentas de Ahorro
- Múltiples cuentas de ahorro
- Soporte para COP y USD
- Cálculo automático de saldos desde movimientos
- Vista detallada de transacciones por cuenta

### 📈 Presupuestos
- Presupuestos mensuales por categoría
- Seguimiento de progreso visual
- Alertas cuando se acerca al límite

### 🎯 Metas de Ahorro
- Definición de metas con fecha objetivo
- Seguimiento de progreso
- Aportes parciales

### 📥 Importación de Datos
- Importación desde archivos CSV
- Procesamiento inteligente con IA (Gemini)
- Detección automática de categorías
- Vista previa antes de importar

### 📤 Exportación
- Exportación de datos a CSV
- Generación de reportes PDF
- Compartir reportes directamente

### ⚙️ Configuraciones
- Moneda preferida
- Recordatorios de gastos diarios
- Recálculo de saldos
- Limpieza de datos

## 🛠️ Tecnologías

- **Framework:** React Native con Expo SDK 54
- **Lenguaje:** TypeScript
- **Navegación:** Expo Router (file-based routing)
- **Estado:** Zustand
- **Base de datos:** expo-sqlite (SQLite local)
- **UI Components:** Componentes personalizados
- **Gráficos:** react-native-gifted-charts
- **Notificaciones:** expo-notifications
- **IA:** Google Gemini API (para importación CSV)

## 📁 Estructura del Proyecto

```
MisFinanzas/
├── app/                      # Rutas (Expo Router)
│   ├── (tabs)/              # Tabs principales
│   │   ├── index.tsx        # Dashboard
│   │   ├── expenses.tsx     # Gastos
│   │   ├── income.tsx       # Ingresos
│   │   ├── accounts.tsx     # Cuentas
│   │   └── settings.tsx     # Configuración
│   ├── expense/             # Rutas de gastos
│   ├── income/              # Rutas de ingresos
│   ├── card/                # Rutas de tarjetas
│   ├── savings/             # Rutas de ahorros
│   └── ...
├── src/
│   ├── components/          # Componentes reutilizables
│   │   ├── ui/             # Componentes base (Button, Card, Input)
│   │   └── import/         # Componentes de importación
│   ├── screens/            # Pantallas principales
│   ├── stores/             # Estado global (Zustand)
│   ├── services/           # Servicios (DB, API, etc.)
│   ├── constants/          # Constantes (theme, categories)
│   ├── types/              # Tipos TypeScript
│   └── hooks/              # Custom hooks
├── assets/                  # Imágenes y fuentes
└── ...
```

## 🚀 Instalación

### Prerrequisitos

- Node.js 18+
- npm o yarn
- Expo CLI
- iOS Simulator (Mac) o Android Emulator

### Pasos

1. **Clonar el repositorio**
   ```bash
   git clone https://github.com/tu-usuario/MisFinanzas.git
   cd MisFinanzas
   ```

2. **Instalar dependencias**
   ```bash
   npm install
   ```

3. **Iniciar el servidor de desarrollo**
   ```bash
   npx expo start
   ```

4. **Ejecutar en dispositivo/emulador**
   - Presiona `i` para iOS Simulator
   - Presiona `a` para Android Emulator
   - Escanea el QR con Expo Go (desarrollo)

## 📱 Ejecutar en Dispositivo Físico

### Development Build (Recomendado)
```bash
# iOS
npx expo run:ios --device

# Android
npx expo run:android --device
```

### Expo Go (Limitado)
Escanea el código QR con la app Expo Go.

## 🔧 Configuración

### API Key de Gemini (Opcional)
Para usar la importación inteligente de CSV:

1. Obtén una API key en [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Ve a Configuración > Clave API Gemini en la app
3. Ingresa tu API key

## 📊 Categorías de Gastos

La app incluye categorías predefinidas:

| Categoría | Icono |
|-----------|-------|
| Alimentación | 🍔 |
| Transporte | 🚗 |
| Entretenimiento | 🎬 |
| Salud | 💊 |
| Educación | 📚 |
| Servicios | 💡 |
| Compras | 🛍️ |
| Hogar | 🏠 |
| Viajes | ✈️ |
| Mascotas | 🐕 |
| Tecnología | 💻 |
| Ropa | 👕 |
| Belleza | 💄 |
| Deportes | ⚽ |
| Suscripciones | 📺 |
| Ahorros | 🏦 |
| Otros | 📦 |

## 🤝 Contribuir

Las contribuciones son bienvenidas. Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📝 Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.

## 👤 Autor

**Tu Nombre**
- GitHub: [@AndiEspejo](https://github.com/AndiEspejo)

## 🙏 Agradecimientos

- [Expo](https://expo.dev/) por el excelente framework
- [Zustand](https://github.com/pmndrs/zustand) por el manejo de estado simple
- [React Native Gifted Charts](https://github.com/Abhinandan-Kushwaha/react-native-gifted-charts) por los gráficos

---

<p align="center">
  Hecho con ❤️ en Colombia 🇨🇴
</p>
