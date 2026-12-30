const btn= document.getElementById("btnperfil"); 
const menu= document.getElementById("menuPerfil"); 

btn.addEvenlistener("click", () => {
    menu.classList.toggle("mostrar"); 
}); 


//Cerrar al salir// 
document.addEventListener("click", (e) => {
    if(!e.target.closet("perfil")){
        menu.classList.remove("mostrar"); 
    }
}); 

function cambiarCuenta(usuario) {
    window.location.href = 
    "/login?cuenta=" + encodeURIComponent(usuario); 
}

function cerrarSesion(){
    window.location.href = "/logout";
}

//Abrir perfil de usuario//
function abrirPerfil() {
    document.getElementById("modalperfil").style.display = "flex";
    cargarPerfil();
}

//Cerrar perfil de usuario//
function cerrarPerfil(){
    document.getElementById("modalperfil").style.display = "none";
}

//Informacion de perfil// 
async function cargarperfil() {
const respuesta = await fetch("/api/profile", {
    credentials: "include",
});
}

if (!respuesta.ok) {
    alert("No se cargo el perfil"); 
    return;
}

const usuario = await respuesta.json();
document.getElementById("nombre").value = usuario.nombre;
document.getElementById("correo").value = usuario.correo;
document.getElementById("telefono").value = usuario.telefono;
document.getElementById("foto").src = usuario.foto;

//Guardar cambios de perfil//
async function guardarCambios() {
    const datos = {
        nombre: document.getElementById("nombre").value,
        correo: document.getElementById("correo").value,
        telefono: document.getElementById("telefono").value,
    };
};
const respuesta = await fetch("/api/profile", {
    method: "PUT",
    credentials: "include",
    headers: {
        "Content-Type": "application/json",
    },
    body: JSON.stringify(datos),    
}); 
if (!respuesta.ok) {
    alert("Perfil actualizado correctamente"); 
    return;
} else {
    alert("No se guardaron los cambios");
}

//Cambiar foto de perfil//
async function cambiarFoto(event) {
const archivo = event.target.files[0];
if (!archivo) {         
    return;     
}
if (!archivo.type.startsWith("image/")) {
    alert("Por favor seleccione formato valido.");
    return;
} 
const datos = new FormData();
datos.append("foto", archivo);

const respuesta = await fetch("/api/profile/photo", {
    method: "POST",
    credentials: "include",
    body: datos,
});
if (!respuesta.ok) {
    const resultado = await respuesta.json();
    document.getElementById("foto").src = 
    resultado.foto + "?t=" + Date.now(); 
    alert("Foto de perfil actualizada correctamente");
} else {
    alert("No se pudo actualizar la foto de perfil");
   }
}

//Borrar perfil// 
async function borrarPerfil() {
const confirmacion = confirm("¿Está seguro de que desea borrar su perfil? Esta acción no se puede deshacer.");
if (!confirmacion) {
    return;
}
const respuesta = await fetch("/api/profile", {
    method: "DELETE",
    credentials: "include",
});
}

if (!respuesta.ok) {
    alert("Perfil eliminado correctamente");
    window.location.href = "/login";
} else {
    alert("No se pudo eliminar el perfil");
}

//Aislante de usuarios// 
const identificador = {
    id: 1,
    nombre: "Agricultor", 
    
    Cuentas: [
        {
            id: 101,
            nombre: "Cuenta Agricultor"
        },
        {
            id: 102,
            nombre: "Cuenta Comprador"
        }
    ]
};

//Identificador de usuario//
const cantidad = identificador.cuentas.length;

if(cantidad === 1) {
    console.log("El usuario tiene una sola cuenta");
} else if (cantidad > 1) {
    console.log("El usuario tiene varias cuentas");
}else{
    console.log("El usuario no tiene cuentas");
}
