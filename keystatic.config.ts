import { collection, config, fields, singleton } from "@keystatic/core";

export default config({
  storage:
    process.env.NODE_ENV === "development"
      ? { kind: "local" }
      : { kind: "github", repo: { owner: "jucamohedano", name: "lucena" } },
  ui: { brand: { name: "Lucena" } },
  collections: {
    categorias: collection({
      label: "Categorías",
      slugField: "nombre",
      path: "content/categorias/*",
      schema: {
        nombre: fields.slug({ name: { label: "Nombre" } }),
        descripcion: fields.text({ label: "Descripción", multiline: true }),
        orden: fields.integer({ label: "Orden en el menú", defaultValue: 1 }),
        mostrarEnMenu: fields.checkbox({ label: "Mostrar en el menú", defaultValue: true }),
      },
    }),
    productos: collection({
      label: "Productos",
      slugField: "nombre",
      path: "content/productos/*",
      schema: {
        nombre: fields.slug({ name: { label: "Nombre" } }),
        categoria: fields.relationship({ label: "Categoría", collection: "categorias", validation: { isRequired: true } }),
        descripcion: fields.text({
          label: "Descripción",
          multiline: true,
          validation: { length: { min: 1 } },
        }),
        sensorial: fields.text({
          label: "Frase sensorial",
          validation: { length: { min: 1 } },
        }),
        notas: fields.array(fields.text({ label: "Nota" }), {
          label: "Notas de cata (exactamente 3)",
          itemLabel: (props) => props.value,
          validation: { length: { min: 3, max: 3 } },
        }),
        ingredientes: fields.array(fields.text({ label: "Ingrediente" }), {
          label: "Ingredientes con nombre propio (2-3)",
          itemLabel: (props) => props.value,
          validation: { length: { min: 2, max: 3 } },
        }),
        precioCents: fields.integer({ label: "Precio (céntimos, IVA incluido)", validation: { min: 1 } }),
        imagen: fields.image({
          label: "Imagen",
          directory: "public/images/productos",
          publicPath: "/images/productos/",
          validation: { isRequired: true },
        }),
        disponible: fields.checkbox({ label: "Disponible", defaultValue: true }),
        formato: fields.text({ label: "Formato (texto sobre el nombre)", defaultValue: "Caja de doce galletas" }),
      },
    }),
    paginas: collection({
      label: "Páginas",
      slugField: "titulo",
      path: "content/paginas/*",
      schema: {
        titulo: fields.slug({ name: { label: "Título" } }),
        mostrarEnMenu: fields.checkbox({ label: "Mostrar en el menú", defaultValue: false }),
        contenido: fields.document({
          label: "Contenido",
          formatting: true,
          links: true,
          images: { directory: "public/images/paginas", publicPath: "/images/paginas/" },
        }),
      },
    }),
  },
  singletons: {
    inicio: singleton({
      label: "Página de inicio",
      path: "content/inicio",
      schema: {
        eyebrow: fields.text({ label: "Texto sobre el titular" }),
        titular: fields.text({ label: "Titular" }),
        subtitular: fields.text({ label: "Subtitular", multiline: true }),
        claim: fields.text({ label: "Línea de claims" }),
        historiaTitulo: fields.text({ label: "Historia — título" }),
        historiaTexto: fields.text({ label: "Historia — texto", multiline: true }),
        cita: fields.text({ label: "Cita de la artesana", multiline: true }),
      },
    }),
    estuche: singleton({
      label: "El estuche",
      path: "content/estuche",
      schema: {
        titulo: fields.text({ label: "Título" }),
        intro: fields.text({ label: "Introducción", multiline: true }),
        precioCents: fields.integer({ label: "Precio (céntimos, IVA incluido)", validation: { min: 1 } }),
      },
    }),
    resultado: singleton({
      label: "Gracias / Cancelado",
      path: "content/resultado",
      schema: {
        graciasTitulo: fields.text({ label: "Gracias — título" }),
        graciasTexto: fields.text({ label: "Gracias — texto", multiline: true }),
        canceladoTitulo: fields.text({ label: "Cancelado — título" }),
        canceladoTexto: fields.text({ label: "Cancelado — texto", multiline: true }),
      },
    }),
    ajustes: singleton({
      label: "Ajustes",
      path: "content/ajustes",
      schema: {
        marca: fields.text({ label: "Nombre de la marca" }),
        pieDePagina: fields.text({ label: "Texto del pie de página" }),
        whatsapp: fields.text({ label: "Enlace de WhatsApp" }),
        instagram: fields.text({ label: "Enlace de Instagram" }),
        email: fields.text({ label: "Email de contacto" }),
        envioCents: fields.integer({ label: "Gastos de envío (céntimos)", defaultValue: 495 }),
        gratisDesdeCents: fields.integer({ label: "Envío gratis a partir de (céntimos)", defaultValue: 4000 }),
      },
    }),
  },
});
