from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from . import models, schemas, auth, encryption
from .database import engine, get_db
from fastapi.middleware.cors import CORSMiddleware
import pymysql

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="DBOps Studio")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

# --- Dependencies ---
def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = auth.jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except auth.JWTError:
        raise credentials_exception
    user = db.query(models.User).filter(models.User.email == email).first()
    if user is None:
        raise credentials_exception
    return user

# --- Auth Endpoints ---
@app.post("/signup", response_model=schemas.Token)
def signup(user: schemas.UserCreate, db: Session = Depends(get_db)):
    if user.password != user.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match")
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    new_org = models.Organization(name=user.org_name)
    db.add(new_org)
    db.commit()
    db.refresh(new_org)

    hashed_pwd = auth.get_password_hash(user.password)
    new_user = models.User(
        email=user.email,
        hashed_password=hashed_pwd,
        organization_id=new_org.id
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    access_token = auth.create_access_token(data={"sub": new_user.email})
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    access_token = auth.create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/auth/login", response_model=schemas.Token)
def login_json(user: schemas.UserLogin, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if not db_user or not auth.verify_password(user.password, db_user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    access_token = auth.create_access_token(data={"sub": db_user.email})
    return {"access_token": access_token, "token_type": "bearer"}


# --- Connections Endpoints ---
@app.get("/connections", response_model=list[schemas.ConnectionOut])
def list_connections(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    connections = db.query(models.Connection).filter(models.Connection.organization_id == current_user.organization_id).offset(skip).limit(limit).all()
    return connections

@app.post("/connections", response_model=schemas.ConnectionOut)
def create_connection(conn: schemas.ConnectionCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    encrypted_pw = encryption.encrypt_password(conn.password)
    db_conn = models.Connection(
        name=conn.name,
        host=conn.host,
        port=conn.port,
        db_user=conn.db_user,
        database_name=conn.database_name,
        encrypted_password=encrypted_pw,
        user_id=current_user.id,
        organization_id=current_user.organization_id
    )
    db.add(db_conn)
    db.commit()
    db.refresh(db_conn)
    return db_conn

@app.post("/connections/{conn_id}/test")
def test_connection(conn_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    conn = db.query(models.Connection).filter(models.Connection.id == conn_id, models.Connection.organization_id == current_user.organization_id).first()
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found")
    
    decrypted_pw = encryption.decrypt_password(conn.encrypted_password)
    try:
        connection = pymysql.connect(
            host=conn.host,
            user=conn.db_user,
            password=decrypted_pw,
            database=conn.database_name,
            port=conn.port,
            connect_timeout=5
        )
        connection.ping(reconnect=False)
        connection.close()
        return {"status": "success", "message": "Connection successful"}
    except Exception as e:
        return {"status": "error", "message": str(e)}
