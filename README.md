# Artwork Gallery — MERN CRUD

Galería de arte con CRUD completo (crear, leer, editar, eliminar) y subida real
de imágenes, construida con el stack MERN: **M**ongoDB, **E**xpress, **R**eact, **N**ode.

Proyecto: cualquiera puede ver la galería, pero solo los usuarios
registrados pueden subir, editar o eliminar sus propias obras.

## Stack y dependencias

**Backend**: `express`, `mongoose`, `cors`, `dotenv`, `jsonwebtoken`, `bcryptjs`, `multer`,
`sharp` (comprime las imágenes al subirlas), `zod` (validación de datos de entrada),
`express-rate-limit` (protege login/registro de fuerza bruta).
Como devDependencies para tests: `mongodb-memory-server`, `supertest`.

**Frontend**: `react`, `react-dom` únicamente en producción (todo lo demás son
herramientas de desarrollo: Vite, ESLint, Prettier).

### Tests

El backend tiene tests automatizados con el test runner nativo de Node
(`node --test`) + `supertest`. Corren contra una base MongoDB en memoria
(`mongodb-memory-server`), así que **nunca tocan la base de datos real** 

```bash
npm test
```

## Funciones de la galería

- **Me gusta**: cualquier usuario logueado puede dar/quitar like a cualquier
  obra (no solo el dueño). El contador de likes es real y se guarda en MongoDB
  (campo `likedBy` en cada obra, un array de ids de usuario).
- **Compartir**: copia al portapapeles un enlace directo a la imagen (o abre
  el selector nativo de compartir en móviles, si el navegador lo soporta).
- **Ver en tamaño completo**: al hacer clic en la imagen o en el ícono de ojo
  se abre un visor (lightbox) a pantalla completa; se cierra con la tecla
  Escape, el botón "×" o haciendo clic fuera de la imagen.
- Cada acción (me gusta, compartir, ver, editar, eliminar) tiene su propio
  color para distinguirse de un vistazo.
- **Búsqueda y orden**: barra de búsqueda por título (con debounce) y selector
  para ordenar por más recientes o más gustadas.
- **Paginación**: la galería carga de a 12 obras, con un botón "Cargar más"
  al final en vez de traer todo de una vez.
- **"Mis obras"**: con sesión iniciada, un botón en el header filtra la
  galería para mostrar solo tus propias obras.
- **Imágenes comprimidas automáticamente**: al subir una imagen, el backend
  la redimensiona (máx. 1600px de ancho) y la convierte a WEBP con sharp
  antes de guardarla — pesa menos en disco (importante en un plan gratuito)
  y carga más rápido en el sitio.
- **Estados de carga cuidados**: skeletons animados mientras carga la
  galería (en vez de un texto plano), y un modal de confirmación propio
  (no el `confirm()` nativo del navegador) al eliminar una obra.

## Detalles técnicos del backend

- **Validación de datos**: todos los `body`/`query` de las rutas se validan
  con `zod` antes de tocar la base de datos (`middleware/validate.js` +
  `schemas/`), en vez de chequeos manuales con `if`.
- **Rate limiting**: `login` y `register` están protegidos con
  `express-rate-limit` (20 intentos / 15 min por IP) contra fuerza bruta.
- **Compresión de imágenes**: `multer` recibe el archivo en memoria y
  `sharp` lo redimensiona/comprime a WEBP antes de escribirlo a disco
  (`middleware/upload.js`).
- **`app.js` separado de `server.js`**: `app.js` solo arma la app de Express
  (middlewares y rutas); `server.js` hace el "bootstrap" real (valida
  variables de entorno, conecta Mongo, escucha el puerto). Esto es lo que
  permite testear las rutas con `supertest` sin levantar un servidor de
  verdad ni depender de la base de datos de Atlas.

```
                                  .+###+     +####+                             
                              ##########*****##########                         
                           -############***:**#**########*                      
                         @#############* **: *#############**                   
                       ##############*****:=*********######****                 
                      %########**:#####################=*********               
                     @######***############################*******+             
                    =@####**=###############################*******+            
                   -@@@@#*+###################################*****++           
                   @@@@@@ ####################################@% *++++          
                  #%*@@@ #################*###################*@@*++++          
                  @***@ @@@@%############***###*####*########@@@@@@++++         
                 ##***#@@@@@@##@###%#####****#***###***#@#@%@@@@@@*@-++         
                 #***@#@@#@@@@@##@@*@@@#****=**@**@%**@@@*@@#@@**@***+++        
                #*-####%%*#%#@@@@@*+@#@@@@@:-@ @@#@+@#@*@**%*@*@*****++*--      
               ##*#*###****#####@* *@@##@*@==.+.*@*@-@*@.**-********+++++=-     
            ##****###*****#####** *:=*****+:==# *** *.* * ++**+*****+*+*+ ++    
          *+****###******##*##** *.:*+*+***#:*%+*+*-+**  *.:-.+*+*****+* ++     
         *.*+.*#**=*+******#**+#+ .*+.+++##-+%% #++ +# +#*. +++ *+******+*+-:=  
        ::.+*+-*-*+++*****+*:-:-:------##+.%#%-  +.:=*= ==-#-:++-*:*++***+=+--  
          .-+-+=+=++=******+=..=+..=:##.#*%%% *%+*:*=.      +*=++ --+*++*+++=.  
         +=+ +++++++****+*.-   .      ###%%### ####-   ..# #  + #+ --=+++++++=  
        ++. +=+  +****+* ##  *.  @@@%:+#%%%%%%%%%%% :.  @@:@#=### *#*** ++++:.  
        ++ ::+  +**:++* *@@@#@.:   :.%%%%%%%%%%%%%%%#.. # :-@#####.-###**+=++.  
           :-=:+:+--++# # @@%--@:::#*@%%%%%%%%%%%%%%*=:++..+*####-=-#####*::+   
             ++*####:.#*##%@@@@%#**%%%%%%%%%%%%%%%%%%%%%%%%%######*-=######*++  
             ######=*+ +%%%*@@@%%%%%%%%%%%%%@++%%%%%%%%%%%%##### +++:#######=   
            =#####+#-+++++=%#@@@%%%%%%%%%%%%%%%%%%%%%%%%%%###=++++++-#####.*:   
            #####*#=+++++ =:-#@@%%%%%%%%%%%*###+%%%%%%%%%### +++++++-#####**    
          .#######+++=++++++-==@@%%%%%%%%%%+-:--#%%%%%%%###::+++++++-*##= **    
         ########*++=.+++ .-:=+=@@%%%%%%%%%%%%%%%%%%%%%###=+-++++++++*#.**#*    
        #######* ++::++ +++:-=+ + @%%%%%%%%%%%%%%%%%%%##++=+-++++++++**####*    
       #*#####*+++.+++++  ++-=   +.%%%%%%%%%%%%%%%%%#.+   ++-++++++-:*####      
     ***####**+++=+:++++++=+-..+++%%%##.%%%%%%%%##.*-++++++::+++++=:*#####.     
    #**##*#=:=++:+=++.+ ++.+:+++: %%%%#####+:::++*##-+++++.-+++++ ==*####       
   #*+##* .:-++++++++=++ +.++++ +%%%%%%#############:.++==+:-.+++ +*#*##        
  #= ##  + -+++++ +++++++++++ %%%%%%%%%%%%#########=-= +++.+-=++ **#*#*         
 #+ *#  * ++++ +++++:+@@@@@--%%%%%%%%%%%%%%###########++ +.-:++ **#*#*          
.+ :#+ .+ .++==.%%%%%%%%@.@**:%%%%%%%%%%#%%%######*######.#%.. ****#+           
*  *#+ +* +-%%%%%%%%%%%%%@+@@=@%%%%%%%%%%#%%%############%%+*--****==           
*  ****++ %%%%%%%%%%%%%%%%@-@@%@ #%%%%%%%##%%%%%#####%%%%%%%-**+* %%%%%%%%*     
   =*+** %%%%%%%%%%%%%%%%%.*#@@@@@##%% %%%##%%%%%%%%%## %%%#*.  @%%%%%%%%%%%%   
   ** **%%%%%%%%%%%%%%%%%%%@*@@@@ @*#####%%+#%%%%%%%-%%%%%%%*.@# #%%%%%%%%%%%%  
    : * %%%%%%%%%%%%%%%%%%%--@@@@#%=@-%%%%%%%%%%%%%%%%%%%%%+%%@@@ :%%%%%%%%%%%% 
       @@%%%%%%%%%%%%%%%%%#--@@@@@@@@=@@-%%%%%%%%%%%%%%%%%%@+@@@@%.-%%%%%%%%%%%%
       @@%%%%%%%%%%%%%%%###=@@@@@@@@@@@@ @@@+%%%%%%%%%%%% @-@@@@@@#-=%%%%%%%%%%%
        @@%%%%%%%%%%%%%####=@@@@@@@@@@@@@@@*@@@@  %%%. @@ @@@@#@@@@%-*%%%%%%%%%#
        @@%%%%%%%%%%%%%####--@@@@@@@@@@@@@@@@@@@@@   %@@@@@@@@@@@@#@%.# #%%%%###
        @@@%%%%%%%%%%%%####=-%@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@%#@#%%%%%%##
         @@@%%%%%%%%%%%%#-*%+%%@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@#*#%%%%%# 
          @@%%%%%%%%%%%%##.=%#@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@#%%%%%# 
          @@@%%%%%%%%%%%%#.-##@#@#@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@#@%%%%##
           @@%%%%%%%%%%%%#####@#@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@#@#@*%%%##
           -@@%%%%%%%%%%%%#+%*#%%@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@%%%%%%*%%##
            @@%%%%%%%%%%%%%#=%%%%%%@@@@@@@@@@@@@@@@@%@@%@@@%%#%%%%%%%%%%%%%-%%##
            *@@%%%%%%%%%%%%#-@#@#@#%%#@#@#@%%@#@#@#%%#@#@#@%###@#@#%%#@#@###%%##
             @@%%%%%%%%%%%%##*#@#@#%%#@#@#@%%@#@#@#%%#####@##*#@#@#%%#@#@#.#%%##
             %@@%%%%%%%%%%%%#.###@#%%#@#@#@%%@###@#%%#@###@##@#@#@##%#*## ##%%##
              @@%%%%%%%%%%%%#####%%%#%%%%%*%%##%%%##%%##%%###%##%%%#########%%%#

```