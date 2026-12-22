from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime

db = SQLAlchemy()
migrate = Migrate()


class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), default='creator')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    quizzes = db.relationship('Quiz', backref='creator', lazy=True)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {'id': self.id, 'username': self.username, 'email': self.email, 'role': self.role}


class Branch(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    code = db.Column(db.String(20), unique=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    questions = db.relationship('Question', backref='branch', lazy=True)

    def to_dict(self):
        return {'id': self.id, 'name': self.name, 'code': self.code}


class Quiz(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    creator_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    settings = db.Column(db.Text, default='{}')
    user_fields = db.Column(db.Text, default='[]')
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    questions = db.relationship('Question', backref='quiz', lazy=True, cascade='all, delete-orphan')
    links = db.relationship('QuizLink', backref='quiz', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id, 'title': self.title, 'description': self.description,
            'creator_id': self.creator_id, 'settings': self.settings,
            'user_fields': self.user_fields, 'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class Question(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quiz.id'), nullable=False)
    branch_id = db.Column(db.Integer, db.ForeignKey('branch.id'), nullable=True)
    question_text = db.Column(db.Text, nullable=False)
    question_type = db.Column(db.String(20), default='mcq')
    options = db.Column(db.Text)
    correct_answer = db.Column(db.Text)
    points = db.Column(db.Integer, default=1)
    order_index = db.Column(db.Integer, default=0)

    def to_dict(self):
        return {
            'id': self.id, 'quiz_id': self.quiz_id, 'branch_id': self.branch_id,
            'question_text': self.question_text, 'question_type': self.question_type,
            'options': self.options, 'correct_answer': self.correct_answer,
            'points': self.points, 'order_index': self.order_index
        }


class QuizLink(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quiz.id'), nullable=False)
    link_code = db.Column(db.String(50), unique=True, nullable=False)
    title = db.Column(db.String(200))
    settings_overrides = db.Column(db.Text, default='{}')
    max_attempts = db.Column(db.Integer, default=0)
    expires_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    attempts = db.relationship('Attempt', backref='link', lazy=True)

    def to_dict(self):
        return {
            'id': self.id, 'quiz_id': self.quiz_id, 'link_code': self.link_code,
            'title': self.title, 'settings_overrides': self.settings_overrides,
            'max_attempts': self.max_attempts, 'expires_at': self.expires_at.isoformat() if self.expires_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class Attempt(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    quiz_link_id = db.Column(db.Integer, db.ForeignKey('quiz_link.id'), nullable=False)
    user_data = db.Column(db.Text, default='{}')
    branch = db.Column(db.String(50))
    score = db.Column(db.Integer, default=0)
    started_at = db.Column(db.DateTime, default=datetime.utcnow)
    completed_at = db.Column(db.DateTime, nullable=True)
    answers = db.relationship('Answer', backref='attempt', lazy=True, cascade='all, delete-orphan')


class Answer(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    attempt_id = db.Column(db.Integer, db.ForeignKey('attempt.id'), nullable=False)
    question_id = db.Column(db.Integer, db.ForeignKey('question.id'), nullable=False)
    answer_text = db.Column(db.Text)
    is_correct = db.Column(db.Boolean, default=False)
