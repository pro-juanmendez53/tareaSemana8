const express = require('express');

//crear un servidor basico con express que escuche en el puerto 3000
const app = express();
app.use(express.json());

// crear un array de tareas de ejemplo:
const tareas = [
    { id: 1, titulo: 'Tarea 1', completada: false },
    { id: 2, titulo: 'Tarea 2', completada: true },
    { id: 3, titulo: 'Tarea 3', completada: false }
];

app.get('/', (req, res) => {
    res.send('Hello, World! API DE tareas ful');
});

// crear una ruta GET para /tareas que retorne el array de tareas en formato json
app.get('/tareas', (req, res) => {
    res.json(tareas);
});




// Crear el middleware validateid que valide que el id sea numerico y existente, si no retorna un error 404 en formato json
const validateId = (req, res, next) => {
    const { id } = req.params;
    if (!/^\d+$/.test(id)) {
        return res.status(404).json({ error: 'ID no válido.' });
    }
    const tarea = tareas.find(t => t.id === parseInt(id));
    if (!tarea) {
        return res.status(404).json({ error: 'Tarea no encontrada.' });
    }
    next();
};

app.use('/tareas/:id', validateId);


//INICIO DE TAREA SEMANA 8:


//Crear middleware que valide si en los "headers" existe una clave x-api-key
const validateApiKey = (req, res, next) => {
    const apiKey = req.headers['x-api-key'];
    if (!apiKey || apiKey !== 'mi-clave-secreta') {
        return res.status(403).json({ error: 'Acceso denegado. API key no válida.' });
    }
    next();
};

app.use(validateApiKey); 



// ahora implementemos un middleware con restricción de "ip" que solo permita acceder si la ip es 127.0.0.1 o desde un puerto especifico, si la peticion viene de otra ip responder con un error 403 forbidden 

const validateIp = (req, res, next) => {
    const ip = req.ip;
    const puerto = req.socket.localPort;
    if (ip !== '127.0.0.1' && puerto !== 3000) {
        return res.status(403).json({ error: 'Acceso denegado. IP no permitida.' });
    }
    next();
};

app.use(validateIp);





//implementemos un middleware loggin detallado (registrar metodo y ruta (y fecha y hora) de cada peticion que llega al servidor) 

const loggerDet = (req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.url}`);
    next();
};

app.use(loggerDet);



//implementa middleware de validacion avanzada (al crear tarea debe tener minimo 5 caracteres y no debe existir otra tarea con el mismo titulo, si no cumple retornar error "la tarea debe tener 5 caracteres") 

const validateTarea = (req, res, next) => {
    const { titulo } = req.body;
    if (!titulo || titulo.length < 5) {
        return res.status(400).json({ error: 'La tarea debe tener 5 caracteres.' });
    }
    const existe = tareas.some(t => t.titulo === titulo);
    if (existe) {
        return res.status(400).json({ error: 'Ya existe una tarea con ese nombre.' });
    }
    next();
};

app.use('/tareas', validateTarea);




//implementemos middleware de control de carga (rate limit simulado) que permita maximo 5 peticiones por minuto por ip, si se supera retornar error "intentelo mas tarde"  

const rateLimit = {};
const RATE_LIMIT = 5;
const RATE_LIMIT_INTERVAL = 60000;

const rateLimitMiddleware = (req, res, next) => {
    const ip = req.ip;
    const now = Date.now();

    if (!rateLimit[ip]) {
        rateLimit[ip] = { count: 0, startTime: now };
    }

    const elapsedTime = now - rateLimit[ip].startTime;

    if (elapsedTime > RATE_LIMIT_INTERVAL) {
        rateLimit[ip] = { count: 1, startTime: now };
    } else {
        rateLimit[ip].count++;
    }

    if (rateLimit[ip].count > RATE_LIMIT) {
        return res.status(429).json({ error: 'Intentelo mas tarde' });
    }

    next();
};

app.use(rateLimitMiddleware);




//ayudame con un middleware que normalice datos (convertir titulo a minusculas y eliminar espacios al inicio y final) 

const normalizeData = (req, res, next) => {
    if (req.body.titulo) {
        req.body.titulo = req.body.titulo.trim().toLowerCase();
    }
    next();
};

app.use(normalizeData);



// implementemos middleware de seguridad de metodos prohibidos (bloquerar cualquier peticion Patch o OPTIONS) responder con error "metodo prohibido"

const methodNotAllowed = (req, res, next) => {
    if (req.method === 'PATCH' || req.method === 'OPTIONS') {
        return res.status(405).json({ error: 'Metodo prohibido' });
    }
    next();
};

app.use(methodNotAllowed);


// FIN TAREA














// crear middleware logger que imprima metodo, url y timestamp 
const logger = (req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.url}`);
    next();
};

app.use(logger);




// crear ruta DELETE /tareas/completed que elimine todas las tareas con completada true. usar filter para contar cuantas se borraron
app.delete('/tareas/completed', (req, res) => {
    const tareasEliminadas = tareas.filter(t => t.completada).length;
    tareas = tareas.filter(t => !t.completada);
    res.json({ message: `Se eliminaron ${tareasEliminadas} tareas completadas.` });
});









// Crear ruta POST /tareas que reciba del body y agregue al arreglo
app.post('/tareas', (req, res) => {
    const { titulo, completada } = req.body;

    // Verificar si ya existe una tarea con el mismo titulo
    const existe = tareas.some(t => t.titulo === titulo);
    if (existe) {
        return res.status(400).json({ error: 'Ya existe una tarea con ese nombre.' });
    }

    // Generar un id único (máximo id actual + 1)
    const nuevoId = tareas.length > 0 ? Math.max(...tareas.map(t => t.id)) + 1 : 1;

    const nuevaTarea = {
        id: nuevoId,
        titulo,
        completada: completada ?? false
    };
    tareas.push(nuevaTarea);
    res.status(201).json(nuevaTarea);
});



// Crear ruta PUT /tareas/:id que actualice titulo y completada
app.put('/tareas/:id', (req, res) => {
    const { id } = req.params;
    const { titulo, completada } = req.body;

    // Buscar tarea por ID
    const tarea = tareas.find(t => t.id === parseInt(id));
    if (!tarea) {
        return res.status(404).json({ error: 'Tarea no encontrada.' });
    }

    // Actualizar los campos si se envían
    if (titulo !== undefined) tarea.titulo = titulo;
    if (completada !== undefined) tarea.completada = completada;

    res.json(tarea);
});

    // CREAR RUTA DELETE /tareas/:id que elimine una tarea por ID
app.delete('/tareas/:id', (req, res) => {
    const { id } = req.params;

    // Buscar índice de la tarea por ID
    const index = tareas.findIndex(t => t.id === parseInt(id));
    if (index === -1) {
        return res.status(404).json({ error: 'Tarea no encontrada.' });
    }

    // Eliminar tarea
    tareas.splice(index, 1);
    res.status(204).send();
});



    //








const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

