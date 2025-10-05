import Joi from 'joi';

export const departmentSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).required()
});

export const employeeSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).required(),
  email: Joi.string().email().trim().lowercase().required(),
  departmentId: Joi.number().integer().positive().required()
});

export const leaveRequestSchema = Joi.object({
  employeeId: Joi.number().integer().positive().required(),
  startDate: Joi.date().iso().greater('now').required(),
  endDate: Joi.date().iso().greater(Joi.ref('startDate')).required()
});
